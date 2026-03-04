import { pool } from '../../config/db.js';
import { hashPassword, comparePassword } from '../../utils/password.js';
import { generateAccessToken, generateRefreshToken } from '../../utils/jwt.js';

export class AuthService {
  async register(email: string, password: string, name: string) {
    const hashedPassword = await hashPassword(password);
    const [result]: any = await pool.query(
      'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?)',
      [email, hashedPassword, name]
    );

    const userId = result.insertId.toString();
    const accessToken = generateAccessToken(userId);
    const refreshToken = generateRefreshToken(userId);

    // Persist refresh token hash
    await pool.query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
      [userId, refreshToken, new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)]
    );

    return {
      user: { id: userId, email, name },
      accessToken,
      refreshToken
    };
  }

  async login(email: string, password: string) {
    const [rows]: any = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) throw new Error('Invalid credentials');

    const user = rows[0];
    const isPasswordValid = await comparePassword(password, user.password_hash);
    if (!isPasswordValid) throw new Error('Invalid credentials');

    const userId = user.id.toString();
    const accessToken = generateAccessToken(userId);
    const refreshToken = generateRefreshToken(userId);

    await pool.query(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)',
      [userId, refreshToken, new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)]
    );

    return {
      user: { id: userId, email: user.email, name: user.name },
      accessToken,
      refreshToken
    };
  }
}
