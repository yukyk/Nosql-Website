require('dotenv').config();

const path = require('path');

const express = require('express');
const bodyParser = require('body-parser');

const errorController = require('./controllers/error');
const mongoConnect = require('./util/database').mongoConnect;
const User = require('./models/user');

const app = express();

app.set('view engine', 'ejs');
app.set('views', 'views');

const adminRoutes = require('./routes/admin');
const shopRoutes = require('./routes/shop');

app.use(bodyParser.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  User.findById(process.env.DEFAULT_USER_ID)
    .then(user => {
      req.user = new User(user.name, user.email, user.cart, user._id);
      next();
    })
    .catch(err => console.log(err));
});

app.use('/admin', adminRoutes);
app.use(shopRoutes);

app.use(errorController.get404);

mongoConnect(() => {
  const db = require('./util/database').getDb();
  db.collection('users')
    .findOne()
    .then(existingUser => {
      if (existingUser) {
        process.env.DEFAULT_USER_ID = existingUser._id.toString();
        console.log('Default user already exists:', existingUser._id.toString());
        app.listen(3000);
      } else {
        const user = new User('Test User', 'test@test.com', { items: [] }, null);
        db.collection('users')
          .insertOne({ name: user.name, email: user.email, cart: user.cart })
          .then(result => {
            process.env.DEFAULT_USER_ID = result.insertedId.toString();
            console.log('Created default user:', result.insertedId.toString());
            app.listen(3000);
          });
      }
    })
    .catch(err => console.log(err));
});