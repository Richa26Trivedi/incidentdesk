const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const HttpError = require('../utils/HttpError');
const { validate } = require('../utils/validate');

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const publicUser = (user) => ({ id: String(user._id), name: user.name, email: user.email });

function authController(jwtSecret) {
  const session = (user) => ({
    token: jwt.sign({ sub: String(user._id) }, jwtSecret, { expiresIn: '8h' }),
    user: publicUser(user),
  });

  return {
    async register(req, res) {
      const { name, email, password } = validate(req.body, {
        name: { required: true, max: 60 },
        email: { required: true, max: 120, pattern: EMAIL },
        // bcrypt only reads the first 72 bytes.
        password: { required: true, min: 8, max: 72, trim: false },
      });
      const passwordHash = await bcrypt.hash(password, 10);
      const user = await User.create({ name, email: email.toLowerCase(), passwordHash });
      res.status(201).json(session(user));
    },

    async login(req, res) {
      const { email, password } = validate(req.body, {
        email: { required: true },
        password: { required: true, trim: false },
      });
      const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
      const matches = user && (await bcrypt.compare(password, user.passwordHash));
      // Same message for both cases, so attackers cannot discover registered emails.
      if (!matches) throw new HttpError(401, 'Incorrect email or password');
      res.json(session(user));
    },

    async me(req, res) {
      const user = await User.findById(req.userId);
      if (!user) throw new HttpError(401, 'Account no longer exists');
      res.json({ user: publicUser(user) });
    },

    async listUsers(req, res) {
      const users = await User.find().sort({ name: 1 });
      res.json({ users: users.map((user) => ({ id: String(user._id), name: user.name })) });
    },
  };
}

module.exports = authController;
