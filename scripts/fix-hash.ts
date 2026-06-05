import bcrypt from 'bcryptjs';
import db from '../api/db';

async function fixPasswords() {
  const users = await db('users').select('id', 'username');

  for (const user of users) {
    const password = `${user.username}123`;
    const hash = bcrypt.hashSync(password, 10);
    await db('users').where('id', user.id).update({ password_hash: hash });
    console.log(`Updated ${user.username} with password ${password}`);
  }

  console.log('All passwords updated!');
  process.exit(0);
}

fixPasswords().catch(console.error);
