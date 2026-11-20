require('dotenv').config();

const path = require('path');
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const flagRoutes = require('./routes/flag');
const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');

const User = require('./models/User');
const Post = require('./models/Post');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/flag', flagRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);

// Frontend fallback
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) {
    return next();
  }

  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Create default users
async function createDefaultUsers() {
  const users = [
    { username: 'maram', password: 'maram123' },
    { username: 'ahmed', password: 'ahmed123' },
    { username: 'sara', password: 'sara123' }
  ];

  const createdUsers = {};

  for (const user of users) {
    let existingUser = await User.findOne({ username: user.username });

    if (!existingUser) {
      const passwordHash = await bcrypt.hash(user.password, 10);

      existingUser = await User.create({
        username: user.username,
        passwordHash,
        role: 'user'
      });

      console.log(`User created: ${user.username}`);
    } else {
      console.log(`User already exists: ${user.username}`);
    }

    createdUsers[user.username] = existingUser;
  }

  return createdUsers;
}

async function seedDatabase() {
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password =
    process.env.ADMIN_PASSWORD || '9ELnHWk5ofHes080CxKf8nw1EZ4d4nwtvA6TXMIY';

  let admin = await User.findOne({ username });

  if (!admin) {
    const passwordHash = await bcrypt.hash(password, 10);

    admin = await User.create({
      username,
      passwordHash,
      role: 'admin'
    });

    console.log(`Admin created: ${username}`);
  } else {
    console.log('Admin already exists.');
  }

  // Create normal users
  const users = await createDefaultUsers();

  // Create posts
  const postsCount = await Post.countDocuments();

  if (postsCount === 0) {
    await Post.insertMany([
      {
        content:
          "Travel has always been my passion. I wanted to create a place where people could share the beautiful locations they discover and help others find new experiences around the world. I didn't know how to build a website, so I turned to artificial intelligence to help me transform this idea into reality. Welcome to GreatFind, a community built by travelers, for travelers.",
        author: admin._id,
        authorUsername: admin.username,
        status: 'approved'
      },
      {
        content:
          'Last weekend, I visited Sidi Bou Said and it was an amazing experience. I loved walking through the blue and white streets, drinking coffee while enjoying the sea view, and exploring the traditional houses. This place has a unique charm that makes you forget the busy city life. Definitely one of my favorite places in Tunisia.',
        author: users.maram._id,
        authorUsername: users.maram.username,
        status: 'approved'
      },
      {
        content:
          'I recently explored Matmata and discovered a place unlike anywhere else. The underground houses, the desert landscapes, and the warm hospitality of the locals made this trip unforgettable. It was amazing to see how people adapted to their environment and created a unique way of living. Matmata is definitely a destination that every curious traveler should experience.',
        author: users.ahmed._id,
        authorUsername: users.ahmed.username,
        status: 'approved'
      },
      {
        content:
          'My trip to Djerba was an unforgettable experience. From its golden beaches and clear blue water to its charming markets and unique architecture, every corner of the island has something special to offer. The atmosphere is calm, the people are welcoming, and the beauty of this place makes you want to come back again. A perfect destination for anyone looking for a mix of relaxation and discovery.',
        author: users.sara._id,
        authorUsername: users.sara.username,
        status: 'approved'
      }
    ]);

    console.log('4 posts created.');
  } else {
    console.log('Posts already exist.');
  }
}

// Start server
async function start() {
  const mongoUri =
    process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/greatfind';

  try {
    // On the instancer, depends_on only waits for the mongo container to be
    // created, not for mongod to be ready, and a crashed app is not restarted.
    // Keep retrying for a while instead of exiting on the first failure.
    const maxAttempts = 20;
    for (let attempt = 1; ; attempt++) {
      try {
        await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
        break;
      } catch (err) {
        if (attempt >= maxAttempts) throw err;
        console.log(
          `MongoDB not ready (${err.message}), retry ${attempt}/${maxAttempts}...`
        );
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
    }
    console.log('Connected to MongoDB.');

    await seedDatabase();

    const port = process.env.PORT || 20022;

    app.listen(port, () => {
      console.log(`GreatFind running at http://localhost:${port}`);
    });
  } catch (err) {
    console.error('Could not start the server:', err.message);
    process.exit(1);
  }
}

start();