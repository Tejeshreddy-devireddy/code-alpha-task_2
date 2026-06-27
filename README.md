# ConnectHub

ConnectHub is a complete, modern, production-style Mini Social Media Platform built using the **MERN (MongoDB, Express, React/Vanilla JS, Node)** architecture (featuring a Vanilla JS frontend for maximum performance and clean style design). 

It is designed with rich aesthetics including vibrant gradients, glassmorphism, responsive CSS flexbox/grid layout, and interactive elements. It is ready for demo and submission as a professional-grade college project.

---

## 🚀 Features

### Core Capabilities
* **Authentication**: Secure registration and login using JSON Web Tokens (JWT) and cookies, with password hashing via `bcryptjs`.
* **Dynamic Feed**: Toggle between viewing all public posts or a personalized feed consisting strictly of followed creators.
* **Rich Media Posts**: Publish text posts up to 500 characters and upload images (mimetypes verified on upload).
* **Engagement Engine**: Real-time optimistic liking system and dynamic comments section.
* **Interactive Profiles**: Custom profiles showcasing bio, follower/following counts, profile pictures, and active posts list.
* **Explore Space**: Real-time user search with responsive search result cards.
* **Suggested Users**: Smart recommendations powered by a mutual connection matching algorithm.

### Modern UI Elements
* **Mobile-First Design**: Includes a responsive mobile bottom navigation bar and adaptive layout widgets.
* **Character Counter**: Live validation for posts (limit of 500 characters).
* **Toast Alerts**: Seamless micro-animations for interactions (success, error, information).
* **Image Upload Preview**: Immediate local FileReader previews on image selection.

---

## 🛠️ Technology Stack

* **Frontend**: HTML5, CSS3, Vanilla ES6+ JavaScript, Font Awesome Icons
* **Backend**: Node.js, Express.js
* **Security & Auth**: JWT, HTTP-only Cookie Parser, bcryptjs
* **File Uploads**: Multer middleware (handling size validation and image-only MIME filters)
* **Database**: MongoDB Atlas / local MongoDB, Mongoose ODM
* **Cross-Origin**: CORS middleware

---

## 📂 Folder Structure

```
connecthub/
│
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── postController.js
│   │   ├── userController.js
│   │   └── commentController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   └── uploadMiddleware.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Post.js
│   │   └── Comment.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── postRoutes.js
│   │   ├── userRoutes.js
│   │   └── commentRoutes.js
│   ├── uploads/
│   └── server.js
│
├── frontend/
│   ├── assets/
│   │   ├── images/
│   │   └── icons/
│   ├── css/
│   │   ├── style.css
│   ├── js/
│   │   ├── api.js
│   │   ├── auth.js
│   │   ├── feed.js
│   │   ├── profile.js
│   │   └── main.js
│   ├── index.html
│   ├── login.html
│   ├── register.html
│   ├── profile.html
│   ├── explore.html
│   └── create-post.html
│
├── .env
├── .env.example
├── package.json
└── README.md
```

---

## ⚙️ Environment Setup

Create a `.env` file in the root directory:

```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/connecthub
JWT_SECRET=your_super_secret_jwt_key
NODE_ENV=development
```

---

## 📥 Installation Steps

1. **Clone the Repository**
   ```bash
   git clone <repository-url>
   cd connecthub
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Seed Database (Optional)**
   Populates MongoDB with dummy users, comments, posts, and followers:
   ```bash
   npm run seed
   ```

4. **Run Server**
   ```bash
   npm run dev
   ```

5. **Access Frontend**
   Open `frontend/index.html` in your web browser (using Live Server extension, or served directly from Express on `http://localhost:5000`).

---

## 📑 API Documentation

### Authentication Routes
* `POST /api/auth/register` — Create a new user account.
* `POST /api/auth/login` — Sign in and receive token.
* `GET /api/auth/me` — Retrieve active profile information.
* `GET /api/auth/logout` — Clear token cookies.

### User Routes
* `GET /api/users/search?q=query` — Search users.
* `GET /api/users/suggested` — Returns top 5 suggested users based on mutual connections.
* `GET /api/users/:id` — Retrieve specific user details and posts.
* `PUT /api/users/profile` — Update user bio, name, or profile picture.
* `POST /api/users/:id/follow` — Follow a user.
* `POST /api/users/:id/unfollow` — Unfollow a user.

### Post Routes
* `POST /api/posts` — Create a post (text + optional image attachment).
* `GET /api/posts` — List posts (all or following).
* `PUT /api/posts/:id` — Edit post text.
* `DELETE /api/posts/:id` — Remove post and cascade delete comments.
* `POST /api/posts/:id/like` — Support post.
* `POST /api/posts/:id/unlike` — Remove like.

### Comment Routes
* `POST /api/posts/:id/comments` — Comment on a post.
* `GET /api/posts/:id/comments` — List comments.
* `DELETE /api/comments/:id` — Delete specific comment.

---

## 🧠 Suggested User Algorithm

ConnectHub uses a mutual follower recommendation query:
1. Filters out the current user and profiles they are already following.
2. Checks the intersection of `currentUser.following` and each prospective suggestion's `followers` list.
3. Calculates a `mutualCount`.
4. Returns the top 5 users sorted by descending mutual follower count.

---

## 🔮 Future Improvements

* Add web socket notifications for likes and new comments.
* Implement private chat between connected users.
* Integrate bookmarking features to save posts for later.

---

## 👥 Contributors

* **ConnectHub Dev Team** — *Internship Project Contribution*
