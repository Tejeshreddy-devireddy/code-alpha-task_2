const mongoose = require('mongoose');
const dotenv = require('dotenv');
const User = require('./models/User');
const Post = require('./models/Post');
const Comment = require('./models/Comment');

// Load environment variables
dotenv.config();

const seedData = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/connecthub');
    console.log('MongoDB connected for seeding...');

    // Clear existing data
    await Comment.deleteMany({});
    await Post.deleteMany({});
    await User.deleteMany({});
    console.log('Cleared existing collections...');

    // 1. Create Users (User.create runs the pre-save password-hashing hook)
    const users = await User.create([
      {
        name: 'Jane Doe',
        username: 'jane_doe',
        email: 'jane@example.com',
        password: 'password123',
        bio: 'Travel enthusiast & digital creator 🌍✈️. Sharing my journeys!',
        profilePicture: 'uploads/default-avatar.png',
      },
      {
        name: 'John Smith',
        username: 'john_smith',
        email: 'john@example.com',
        password: 'password123',
        bio: 'Software engineer at ConnectHub. Passionate about Node.js and Vanilla JS! 💻🚀',
        profilePicture: 'uploads/default-avatar.png',
      },
      {
        name: 'Alice Wonder',
        username: 'alice_wonder',
        email: 'alice@example.com',
        password: 'password123',
        bio: 'Curious learner, nature photography lover, and bookworm 📚✨',
        profilePicture: 'uploads/default-avatar.png',
      },
      {
        name: 'Bob Builder',
        username: 'bob_builder',
        email: 'bob@example.com',
        password: 'password123',
        bio: 'Yes we can! Architectural designer and builder 🏗️🏡',
        profilePicture: 'uploads/default-avatar.png',
      }
    ]);

    console.log('Created dummy users...');

    // Destructure users
    const [jane, john, alice, bob] = users;

    // 2. Establish Follow Relationships
    // Jane follows John and Alice
    jane.following.push(john._id, alice._id);
    john.followers.push(jane._id);
    alice.followers.push(jane._id);

    // John follows Jane
    john.following.push(jane._id);
    jane.followers.push(john._id);

    // Alice follows Jane and John
    alice.following.push(jane._id, john._id);
    jane.followers.push(alice._id);
    john.followers.push(alice._id);

    // Save users with follow data
    await Promise.all([jane.save(), john.save(), alice.save(), bob.save()]);
    console.log('Established follow relationships...');

    // 3. Create Posts
    const posts = await Post.create([
      {
        user: john._id,
        content: 'Just launched my new internship project - ConnectHub! Built with Node, Express, MongoDB, and Vanilla JS. Loving this stack! 💻🚀 #webdev #javascript #expressjs #mongodb',
        likes: [jane._id, alice._id], // Jane and Alice liked it
      },
      {
        user: jane._id,
        content: 'Had a wonderful time exploring the beautiful mountains today! Nature never fails to amaze me. 🏔️🌲☀️ #wanderlust #nature #mountainlife',
        likes: [john._id, bob._id],
      },
      {
        user: alice._id,
        content: 'Currently reading "Clean Architecture" by Robert C. Martin. Highly recommend it to anyone wanting to write maintainable code! 📖🤓 #programming #cleanarchitecture #books',
        likes: [john._id],
      },
      {
        user: bob._id,
        content: 'Working on a new house design. Drafting is the best part of the building process! 🏡✏️📐 #architecture #design #worklife',
        likes: [],
      }
    ]);

    console.log('Created dummy posts...');

    // 4. Create Comments
    const [johnPost, janePost, alicePost] = posts;

    // Comments on John's post
    const comment1 = await Comment.create({
      user: jane._id,
      post: johnPost._id,
      content: 'This looks amazing, John! The UI is super smooth. Great job! 👏🔥',
    });
    const comment2 = await Comment.create({
      user: alice._id,
      post: johnPost._id,
      content: 'Wow, stellar work! Can wait to see the code structure! 💻',
    });

    johnPost.comments.push(comment1._id, comment2._id);
    await johnPost.save();

    // Comments on Jane's post
    const comment3 = await Comment.create({
      user: john._id,
      post: janePost._id,
      content: 'Beautiful picture, Jane! Where is this located? 🗺️',
    });
    janePost.comments.push(comment3._id);
    await janePost.save();

    // Comments on Alice's post
    const comment4 = await Comment.create({
      user: john._id,
      post: alicePost._id,
      content: 'Great book choice! It completely changed how I structure my backend applications.',
    });
    alicePost.comments.push(comment4._id);
    await alicePost.save();

    console.log('Created dummy comments...');
    console.log('Database seeding completed successfully!');
    if (require.main === module) {
      process.exit(0);
    }
  } catch (error) {
    console.error('Seeding error:', error);
    if (require.main === module) {
      process.exit(1);
    } else {
      throw error;
    }
  }
};

if (require.main === module) {
  seedData();
} else {
  module.exports = seedData;
}

