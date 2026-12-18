const crypto = require("crypto");
const { sql, getPool } = require("../config/db");
const { notify } = require("../services/notificationService");

const STATUSES = ["pending", "preparing", "shipped", "delivered", "cancelled"];

// what a seller may change an order to (FR-057)
const SELLER_TRANSITIONS = {
  pending: ["preparing"],
  preparing: ["shipped"],
};

function makeOrderNumber() {
  const d = new Date();
  const date =
    String(d.getUTCFullYear()) +
    String(d.getUTCMonth() + 1).padStart(2, "0") +
    String(d.getUTCDate()).padStart(2, "0");
  return `BD-${date}-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
}

async function safeRollback(tx) {
  try {
    await tx.rollback();
  } catch (e) {
    /* already rolled back */
  }
}

function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

// ---------- Buyer: place orders from the cart (FR-052, FR-053, FR-054, FR-051) ----------
async function placeOrder(req, res) {
  const b = req.body || {};
  const shipping = {
    name: clean(b.shipping_name, 150),
    phone: clean(b.shipping_phone, 20),
    city: clean(b.shipping_city, 100),
    address: clean(b.shipping_address, 300),
  };
  const notes = clean(b.notes, 500) || null;

  if (
    !shipping.name ||
    !shipping.phone ||
    !shipping.city ||
    !shipping.address
  ) {
    return res.status(400).json({
      error:
        "shipping_name, shipping_phone, shipping_city and shipping_address are required",
    });
  }

  try {
    const pool = await getPool();
    const tx = new sql.Transaction(pool);
    await tx.begin();

    try {
      // read the cart and lock the products, so nobody else buys the same stock now
      const cart = await new sql.Request(tx).input(
        "buyer_id",
        sql.Int,
        req.user.user_id,
      ).query(`
          SELECT ci.product_id, ci.quantity,
                 p.seller_id, p.price, p.status, p.stock_quantity,
                 o.name AS product_name
          FROM Cart_Items ci
          JOIN Carts c ON c.cart_id = ci.cart_id
          JOIN Products p WITH (UPDLOCK, ROWLOCK) ON p.product_id = ci.product_id
          JOIN Product_Translations o
                ON o.product_id = p.product_id AND o.language = p.original_language
          WHERE c.buyer_id = @buyer_id
          ORDER BY p.seller_id, ci.product_id
        `);
      const rows = cart.recordset;

      if (rows.length === 0) {
        await safeRollback(tx);
        return res.status(400).json({ error: "Your cart is empty" });
      }

      // availability check (FR-051)
      const problems = [];
      for (const r of rows) {
        if (r.status !== "active") {
          problems.push({
            product_id: r.product_id,
            name: r.product_name,
            issue: "unavailable",
          });
        } else if (r.stock_quantity < r.quantity) {
          problems.push({
            product_id: r.product_id,
            name: r.product_name,
            issue: "not_enough_stock",
            in_stock: r.stock_quantity,
          });
        } else if (r.seller_id === req.user.user_id) {
          problems.push({
            product_id: r.product_id,
            name: r.product_name,
            issue: "own_product",
          });
        }
      }
      if (problems.length > 0) {
        await safeRollback(tx);
        return res.status(409).json({
          error: "Some items cannot be ordered. Please update your cart.",
          problems,
        });
      }

      // group the items by seller: one order per seller
      const bySeller = new Map();
      for (const r of rows) {
        if (!bySeller.has(r.seller_id)) bySeller.set(r.seller_id, []);
        bySeller.get(r.seller_id).push(r);
      }

      const created = [];
      let grandCents = 0;

      for (const [sellerId, items] of bySeller) {
        let totalCents = 0;
        const lines = items.map((i) => {
          const unit = Math.round(Number(i.price) * 100);
          const line = unit * i.quantity;
          totalCents += line;
          return { ...i, unit, line };
        });

        const orderNumber = makeOrderNumber();
        const ins = await new sql.Request(tx)
          .input("order_number", sql.NVarChar(30), orderNumber)
          .input("buyer_id", sql.Int, req.user.user_id)
          .input("seller_id", sql.Int, sellerId)
          .input("subtotal", sql.Decimal(12, 2), totalCents / 100)
          .input("total", sql.Decimal(12, 2), totalCents / 100)
          .input("shipping_name", sql.NVarChar(150), shipping.name)
          .input("shipping_phone", sql.NVarChar(20), shipping.phone)
          .input("shipping_city", sql.NVarChar(100), shipping.city)
          .input("shipping_address", sql.NVarChar(300), shipping.address)
          .input("notes", sql.NVarChar(500), notes).query(`
            INSERT INTO Orders
              (order_number, buyer_id, seller_id, subtotal, total,
               shipping_name, shipping_phone, shipping_city, shipping_address, notes)
            OUTPUT INSERTED.order_id
            VALUES
              (@order_number, @buyer_id, @seller_id, @subtotal, @total,
               @shipping_name, @shipping_phone, @shipping_city, @shipping_address, @notes)
          `);
        const orderId = ins.recordset[0].order_id;

        for (const l of lines) {
          await new sql.Request(tx)
            .input("order_id", sql.Int, orderId)
            .input("product_id", sql.Int, l.product_id)
            .input("product_name", sql.NVarChar(200), l.product_name)
            .input("unit_price", sql.Decimal(12, 2), l.unit / 100)
            .input("quantity", sql.Int, l.quantity)
            .input("line_total", sql.Decimal(12, 2), l.line / 100)
            .query(`INSERT INTO Order_Items
                      (order_id, product_id, product_name, unit_price, quantity, line_total)
                    VALUES
                      (@order_id, @product_id, @product_name, @unit_price, @quantity, @line_total)`);

          // hold the stock (FR-065)
          const upd = await new sql.Request(tx)
            .input("product_id", sql.Int, l.product_id)
            .input("qty", sql.Int, l.quantity).query(`UPDATE Products
                    SET stock_quantity = stock_quantity - @qty
                    WHERE product_id = @product_id AND stock_quantity >= @qty`);
          if (upd.rowsAffected[0] === 0) {
            throw new Error("Stock changed during checkout");
          }
        }

        // notifications: the seller has a new order, the buyer is asked to pay
        const related = { type: "order", id: orderId };
        await notify(
          sellerId,
          "order",
          "New order",
          `You have a new order ${orderNumber}. It is waiting for the buyer's payment.`,
          related,
          tx,
        );
        await notify(
          req.user.user_id,
          "order",
          "Order placed",
          `Your order ${orderNumber} was placed. Please complete the payment.`,
          related,
          tx,
        );

        created.push({
          order_id: orderId,
          order_number: orderNumber,
          seller_id: sellerId,
          total: totalCents / 100,
          status: "pending",
          payment_status: "unpaid",
        });
        grandCents += totalCents;
      }

      // empty the cart
      await new sql.Request(tx).input("buyer_id", sql.Int, req.user.user_id)
        .query(`DELETE ci
                FROM Cart_Items ci
                JOIN Carts c ON c.cart_id = ci.cart_id
                WHERE c.buyer_id = @buyer_id`);

      await tx.commit();
      res.status(201).json({
        message: "Order placed",
        orders: created,
        grand_total: grandCents / 100,
        currency: "ETB",
      });
    } catch (err) {
      await safeRollback(tx);
      throw err;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
}

// ---------- Lists (FR-055, FR-056, FR-059) ----------
function makeLister(role) {
  const ownColumn = role === "seller" ? "o.seller_id" : "o.buyer_id";
  const otherColumn = role === "seller" ? "o.buyer_id" : "o.seller_id";

  return async function listOrders(req, res) {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(
      Math.max(parseInt(req.query.limit, 10) || 10, 1),
      50,
    );

    try {
      const pool = await getPool();
      const request = pool
        .request()
        .input("user_id", sql.Int, req.user.user_id)
        .input("offset", sql.Int, (page - 1) * limit)
        .input("limit", sql.Int, limit);

      let statusFilter = "";
      if (STATUSES.includes(req.query.status)) {
        request.input("status", sql.NVarChar(20), req.query.status);
        statusFilter = "AND o.status = @status";
      }

      const result = await request.query(`
        SELECT o.order_id, o.order_number, o.status, o.payment_status,
               o.total, o.shipping_city, o.created_at,
               u.full_name AS other_party_name,
               (SELECT COUNT(*) FROM Order_Items oi WHERE oi.order_id = o.order_id) AS item_lines,
               COUNT(*) OVER() AS total_count
        FROM Orders o
        JOIN Users u ON u.user_id = ${otherColumn}
        WHERE ${ownColumn} = @user_id ${statusFilter}
        ORDER BY o.created_at DESC, o.order_id DESC
        OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
      `);

      const rows = result.recordset;
      res.json({
        page,
        limit,
        total: rows.length > 0 ? rows[0].total_count : 0,
        orders: rows.map(({ total_count, ...rest }) => rest),
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: "Server error" });
    }
  };
}

const myOrders = makeLister("buyer");
const sellerOrders = makeLister("seller");

// ---------- One order, with its items ----------
async function getOrder(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid order id" });
  }

  try {
    const pool = await getPool();
    const r = await pool.request().input("id", sql.Int, id).query(`
        SELECT o.order_id, o.order_number, o.buyer_id, o.seller_id,
               o.status, o.payment_status, o.subtotal, o.total,
               o.shipping_name, o.shipping_phone, o.shipping_city, o.shipping_address,
               o.notes, o.created_at, o.updated_at,
               b.full_name AS buyer_name, s.full_name AS seller_name
        FROM Orders o
        JOIN Users b ON b.user_id = o.buyer_id
        JOIN Users s ON s.user_id = o.seller_id
        WHERE o.order_id = @id
      `);

    const order = r.recordset[0];
    // only the buyer and the seller of this order may see it (BR-015)
    if (
      !order ||
      (order.buyer_id !== req.user.user_id &&
        order.seller_id !== req.user.user_id)
    ) {
      return res.status(404).json({ error: "Order not found" });
    }

    const items = await pool.request().input("id", sql.Int, id)
      .query(`SELECT product_id, product_name, unit_price, quantity, line_total
              FROM Order_Items WHERE order_id = @id ORDER BY order_item_id`);

    res.json({ ...order, currency: "ETB", items: items.recordset });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
}

// ---------- Seller: update the order status (FR-057) ----------
async function updateStatus(req, res) {
  const id = parseInt(req.params.id, 10);
  const next = (req.body || {}).status;
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid order id" });
  }
  if (!STATUSES.includes(next)) {
    return res
      .status(400)
      .json({ error: `status must be one of: ${STATUSES.join(", ")}` });
  }

  try {
    const pool = await getPool();
    const r = await pool
      .request()
      .input("id", sql.Int, id)
      .input("seller_id", sql.Int, req.user.user_id)
      .query(`SELECT status, payment_status, order_number, buyer_id
              FROM Orders WHERE order_id = @id AND seller_id = @seller_id`);

    const order = r.recordset[0];
    if (!order) return res.status(404).json({ error: "Order not found" });

    const allowed = SELLER_TRANSITIONS[order.status] || [];
    if (!allowed.includes(next)) {
      return res
        .status(400)
        .json({
          error: `Cannot change an order from ${order.status} to ${next}`,
        });
    }
    if (next === "preparing" && order.payment_status !== "paid") {
      return res.status(400).json({ error: "Payment is not confirmed yet" });
    }

    const upd = await pool
      .request()
      .input("id", sql.Int, id)
      .input("next", sql.NVarChar(20), next)
      .input("current", sql.NVarChar(20), order.status)
      .query(`UPDATE Orders SET status = @next, updated_at = SYSUTCDATETIME()
              WHERE order_id = @id AND status = @current`);

    if (upd.rowsAffected[0] === 0) {
      return res
        .status(409)
        .json({
          error: "The order was changed by someone else. Please refresh.",
        });
    }

    // tell the buyer (a notification problem never breaks the status change)
    const buyerMessages = {
      preparing: `Your order ${order.order_number} is being prepared.`,
      shipped: `Your order ${order.order_number} has been shipped.`,
    };
    await notify(order.buyer_id, "order", "Order update", buyerMessages[next], {
      type: "order",
      id,
    });

    res.json({ message: "Order status updated", order_id: id, status: next });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
}

// ---------- Buyer: cancel an eligible order (FR-058) ----------
async function cancelOrder(req, res) {
  const id = parseInt(req.params.id, 10);
  if (!Number.isInteger(id)) {
    return res.status(400).json({ error: "Invalid order id" });
  }

  try {
    const pool = await getPool();
    const tx = new sql.Transaction(pool);
    await tx.begin();

    try {
      const r = await new sql.Request(tx)
        .input("id", sql.Int, id)
        .input("buyer_id", sql.Int, req.user.user_id)
        .query(`SELECT status, payment_status, order_number, seller_id
                FROM Orders WITH (UPDLOCK, ROWLOCK)
                WHERE order_id = @id AND buyer_id = @buyer_id`);

      const order = r.recordset[0];
      if (!order) {
        await safeRollback(tx);
        return res.status(404).json({ error: "Order not found" });
      }
      if (order.status !== "pending") {
        await safeRollback(tx);
        return res
          .status(400)
          .json({ error: "This order can no longer be cancelled" });
      }
      if (order.payment_status === "paid") {
        await safeRollback(tx);
        return res
          .status(400)
          .json({
            error:
              "This order is already paid. Please contact the seller for a refund.",
          });
      }

      await new sql.Request(tx).input("id", sql.Int, id)
        .query(`UPDATE Orders SET status = 'cancelled', updated_at = SYSUTCDATETIME()
                WHERE order_id = @id`);

      // give the held stock back
      await new sql.Request(tx).input("id", sql.Int, id).query(`UPDATE p
                SET p.stock_quantity = p.stock_quantity + oi.quantity
                FROM Products p
                JOIN Order_Items oi ON oi.product_id = p.product_id
                WHERE oi.order_id = @id`);

      await notify(
        order.seller_id,
        "order",
        "Order cancelled",
        `Order ${order.order_number} was cancelled by the buyer.`,
        { type: "order", id },
        tx,
      );

      await tx.commit();
      res.json({ message: "Order cancelled", order_id: id });
    } catch (err) {
      await safeRollback(tx);
      throw err;
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Server error" });
  }
}

module.exports = {
  placeOrder,
  myOrders,
  sellerOrders,
  getOrder,
  updateStatus,
  cancelOrder,
};
