import bcrypt from 'bcryptjs';

const passwords = ['admin123', 'compiler123', 'expert123', 'contributor123'];

passwords.forEach(async (pwd) => {
  const hash = await bcrypt.hash(pwd, 10);
  console.log(`${pwd}: ${hash}`);
});

const testHash = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';
bcrypt.compare('admin123', testHash).then((result) => {
  console.log('Test hash match:', result);
});
