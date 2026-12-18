/**
 * Generate bcrypt password hash
 * Usage: node generate-hash.js [password]
 */

const bcrypt = require('bcryptjs');

const password = process.argv[2] || 'admin123';
const saltRounds = 10;

const hash = bcrypt.hashSync(password, saltRounds);

console.log('==========================================');
console.log('Password Hash Generator');
console.log('==========================================');
console.log('');
console.log('Password:', password);
console.log('Salt Rounds:', saltRounds);
console.log('');
console.log('Bcrypt Hash:');
console.log(hash);
console.log('');
console.log('Use this hash in your SQL INSERT statement');
console.log('==========================================');

// Verify the hash works
const isValid = bcrypt.compareSync(password, hash);
console.log('');
console.log('Verification:', isValid ? '✓ Hash is valid' : '✗ Hash is invalid');
console.log('');
