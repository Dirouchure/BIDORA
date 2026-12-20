import { Routes, Route } from 'react-router-dom'
import Home from '../pages/Home'
import Products from '../pages/Products'
import ProductDetail from '../pages/ProductDetail'
import Auctions from '../pages/Auctions'
import Cart from '../pages/Cart'
import Checkout from '../pages/Checkout'
import Orders from '../pages/Orders'
import LiveShopping from '../pages/LiveShopping'
import LiveShoppingSession from '../pages/LiveShoppingSession'
import AddProduct from '../pages/AddProduct'
import Messages from '../pages/Messages'
import Notifications from '../pages/Notifications'
import Profile from '../pages/Profile'
import ForgotPassword from '../pages/ForgotPassword'
import DeliveryDashboard from '../pages/DeliveryDashboard'
import AdminDashboard from '../pages/AdminDashboard'
import About from '../pages/About'
import Contact from '../pages/Contact'
import Login from '../pages/Login'
import Register from '../pages/Register'
import Dashboard from '../pages/Dashboard'
import NotFound from '../pages/NotFound'
import MainLayout from '../layouts/MainLayout'
import AuthLayout from '../layouts/AuthLayout'
import ProtectedRoute from '../components/ProtectedRoute'

function AppRoutes() {
  return (
    <Routes>
      {/* Public & authenticated routes with main layout */}
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/auctions" element={<Auctions />} />
        <Route path="/live-shopping" element={<LiveShopping />} />
        <Route path="/live-shopping/:id" element={<LiveShoppingSession />} />
        <Route path="/cart" element={<ProtectedRoute requiredRole="buyer"><Cart /></ProtectedRoute>} />
        <Route path="/checkout" element={<ProtectedRoute requiredRole="buyer"><Checkout /></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute requiredRole="buyer"><Orders /></ProtectedRoute>} />
        <Route path="/add-product" element={<ProtectedRoute requiredRole="seller"><AddProduct /></ProtectedRoute>} />
        <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/delivery" element={<ProtectedRoute requiredRole="delivery_provider"><DeliveryDashboard /></ProtectedRoute>} />
        <Route path="/about" element={<About />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
        <Route path="/seller/dashboard" element={<ProtectedRoute requiredRole="seller"><Dashboard /></ProtectedRoute>} />
        <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/dashboard" element={<ProtectedRoute requiredRole="admin"><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/products" element={<ProtectedRoute requiredRole="admin"><Dashboard /></ProtectedRoute>} />
      </Route>

      {/* Auth routes with auth layout */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
      </Route>

      {/* 404 Not Found */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default AppRoutes
