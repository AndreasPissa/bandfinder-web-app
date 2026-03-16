const express = require('express');
const path = require('path');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { initDatabase, dropDatabase, getConnection } = require('./database');
const {insertUser, insertBand, insertReview, insertMessage, insertPublicEvent, insertPrivateEvent } = require('./databaseInsert');
const {users, bands,public_events,private_events, reviews, messages} = require('./resources');
const { getAllUsers, getUserByCredentials, updateUser, deleteUser}=require('./databaseQueriesUsers');
const { getAllBands, getBandByCredentials, updateBand, deleteBand}=require('./databaseQueriesBands');
const { getAllReviewsAdmin, getStatistics, updateReviewStatus } = require('./databaseQueriesAdmin');
const OpenAI = require('openai');
const app = express();
const PORT = 3000;
const session=require('express-session');
//security middlewares
app.use(helmet({
    contentSecurityPolicy: false,
}));

//rate limiters
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100, 
    message: 'Too many requests, please try again later'
});
app.use('/api/', apiLimiter);

const apiKey = 'csk-962w6fmxhypc9p8j6mwwpk6ctwekcxrv5r5mdwxvx9cj3pex';
const ai = new OpenAI({
  apiKey: apiKey,
  baseURL: 'https://api.cerebras.ai/v1'
});

app.use(express.json({ limit: '10mb' })); //size limit
app.use(express.static(path.join(__dirname, '..', 'Frontend')));
app.use('/image', express.static(path.join(__dirname, '..', 'image')));
app.use(session({
  secret:"hy359",
  resave:false,
  saveUninitialized:false,
  cookie: { 
      secure: false,
      httpOnly: true,
      sameSite: 'strict',
      maxAge: 24 * 60 * 60 * 1000 //24 hours
  }
}));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'Frontend', 'index.html'));
});


app.get('/initdb', async (req, res) => {
  try {
    const result = await initDatabase();
    res.send(result);
  } catch (error) {
    res.status(500).send(error.message);
  }
});


app.get('/insertRecords', async (req, res) => {
  try {
    for(const user of users)
      var result = await insertUser(user);
    for(const band of bands)
      var result = await insertBand(band);
    for(const pev of public_events)
      var result = await insertPublicEvent(pev);    
    for(const rev of reviews)
      var result = await insertReview(rev);    
    for(const priv of private_events)
      var result = await insertPrivateEvent(priv);    
    for(const msg of messages)
      var result = await insertMessage(msg);
    res.send(result);
  } catch (error) {
    console.log(error.message)
    res.status(500).send(error.message);
  }
});


app.get('/dropdb', async (req, res) => {
  try {
    const message = await dropDatabase();
    res.send(message);
  } catch (error) {
    res.status(500).send(error.message);
  }
});

app.get('/users', async (req, res) => {
  try {
    const users = await getAllUsers();
    res.json(users);
  } catch (error) {
    res.status(500).send(error.message);
  }
});

app.get('/bands', async (req, res) => {
  try {
    const bands = await getAllBands();
    res.json(bands);
  } catch (error) {
    res.status(500).send(error.message);
  }
});

//get public events coordinates
app.get('/publicEvents', async (req, res) => {
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    
    const [rows] = await conn.query(`
      SELECT pe.*, b.band_name, b.music_genres
      FROM public_events pe
      JOIN bands b ON pe.band_id = b.band_id
      WHERE pe.event_datetime >= NOW()
      ORDER BY pe.event_datetime ASC
    `);
    
    res.json({ status: 'success', data: rows });
  } catch (err) {
    console.error('Error fetching public events:', err);
    res.status(500).json({ status: 'error', message: err.message });
  }
});

//user details for login
app.post('/users/details', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Missing username or password' });
  }

  try {
    const users = await getUserByCredentials(username, password);
    if (users.length == 0) {
      return res.status(403).json({error: "Wrong credentials"});
    }
    const user = users[0];
    req.session.user=user;
    res.status(200).json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
//band details for login
app.post('/bands/details', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Missing username or password' });
  }

  try {
    const bands = await getBandByCredentials(username, password);
    if (bands.length == 0) {
      return res.status(403).json({error: "Wrong credentials"});
    }
    const band = bands[0];
    req.session.band=band;
    res.status(200).json(band);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
//check availability of username, email, phone
app.get('/check/username', async (req, res) => {
  const { username } = req.query;
  if (!username) 
    return res.status(400).json({ error: 'Missing username' });
  try{
    const conn= await getConnection();
    await conn.query('USE HY359_2025');
    const [users]=await conn.query('SELECT username FROM users WHERE username = ?', [username]);
    const [bands]=await conn.query('SELECT username FROM bands WHERE username = ?', [username]);
    if(users.length>0 || bands.length>0)
      return res.status(403).json({exists:true, message: 'Username already taken'});
    res.json({exists:false});
  }catch(err){
    res.status(500).json({ error: err.message });
  }
});

app.get('/check/email', async (req, res) => {
  const { email } = req.query;
  if (!email) 
    return res.status(400).json({ error: 'Missing email' });
  try{
    const conn= await getConnection();
    await conn.query('USE HY359_2025');
    const [users]=await conn.query('SELECT email FROM users WHERE email = ?', [email]);
    const [bands]=await conn.query('SELECT email FROM bands WHERE email = ?', [email]);
    if(users.length>0 || bands.length>0)
      return res.status(403).json({exists:true, message: 'Email already taken'});
    res.json({exists:false});
  }catch(err){
    res.status(500).json({ error: err.message });
  }
});

app.get('/check/phone', async (req, res) => {
  const { phone } = req.query;
  if (!phone) 
    return res.status(400).json({ error: 'Missing phone' });
  try{
    const conn= await getConnection();
    await conn.query('USE HY359_2025');
    const [users]=await conn.query('SELECT telephone FROM users WHERE telephone = ?', [phone]);
    const [bands]=await conn.query('SELECT telephone FROM bands WHERE telephone = ?', [phone]);
    if(users.length>0 || bands.length>0)
      return res.status(403).json({exists:true, message: 'Phone already taken'});
    res.json({exists:false});
  }catch(err){
    res.status(500).json({ error: err.message });
  }
});
//registration
app.post('/register/user', async (req, res) => {
  const user = req.body;
  if(!user.username || !user.password || !user.firstname || !user.lastname || !user.email || !user.telephone){
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    await insertUser(user);
    res.json({ message: 'User registered successfully', data: user });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/register/band', async (req, res) => {
  const band = req.body;
  if(!band.username || !band.password || !band.band_name || !band.email || !band.telephone){
    return res.status(400).json({ error: 'Missing required fields' });
  }
  try {
    await insertBand(band);
    res.json({ message: 'Band registered successfully', data: band });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
//check if logged in
app.get('/isLoggedIn',(req,res)=>{
  if(!req.session.user && !req.session.band){
    return res.status(403).json("not logged in");
  }
  const user = req.session.user || req.session.band;
  res.json(user);
});

app.post('/logout',(req,res)=>{
  req.session.destroy();
  res.send("logged out");
});
//update user/band profile
app.post('/users/update', async (req, res) => {
  if (!req.session.user) {
    return res.status(403).json({ error: 'Not logged in' });
  }
  const user = req.body;
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    
    let q = 'UPDATE users SET firstname=?, lastname=?, birthdate=?, gender=?, country=?, city=?, address=?, telephone=?, lat=?, lon=?';
    const params = [user.firstname, user.lastname, user.birthdate, user.gender, user.country, user.city, user.address, user.telephone, user.lat, user.lon];
    
    // Only update password if provided
    if (user.password) {
      q += ', password=?';
      params.push(user.password);
    }
    
    q += ' WHERE username=?';
    params.push(user.username);
    
    await conn.execute(q, params);
    
    req.session.user = {
      ...req.session.user,
      ...user
    };
    
    res.send("User updated");
  }catch(err){
    res.status(500).json({ error: err.message });
  }
});

app.post('/band/update', async (req, res) => {
  if (!req.session.band) {
    return res.status(403).json({ error: 'Not logged in' });
  }

  const band = req.body;
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    
    let q = 'UPDATE bands SET band_name=?, music_genres=?, band_description=?, band_city=?, telephone=?, webpage=?, members_number=?';
    const params = [band.band_name, band.genre, band.description, band.city, band.telephone, band.website, band.num_members];
    
    // Only update password if provided
    if (band.password) {
      q += ', password=?';
      params.push(band.password);
    }
    
    q += ' WHERE username=?';
    params.push(req.session.band.username);
    
    await conn.execute(q, params);
    
    req.session.band = {
      ...req.session.band,
      ...band
    };
    
    res.send("Band updated");
  } catch(err) {
    res.status(500).json({ error: err.message });
  }
});
//get band event requests
app.get('/band/requests', async (req, res) => {
  if (!req.session.band) {
    return res.status(403).json({ error: 'Not logged in' });
  }
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    const [bandRows] = await conn.query(
      'SELECT band_id FROM bands WHERE band_name = ?',
      [req.session.band.band_name]
    );
    
    if (bandRows.length === 0) {
      return res.json([]);
    }
    
    const bandId = bandRows[0].band_id;
    
    const [requests] = await conn.query(
      `SELECT pe.private_event_id, pe.band_id, pe.user_id, pe.event_type, pe.event_datetime as date_time, 
              pe.event_city as city, pe.event_address as address, pe.status, u.firstname as user_firstname
       FROM private_events pe
       JOIN users u ON pe.user_id = u.user_id
       WHERE pe.band_id = ?
       ORDER BY pe.event_datetime DESC`,
      [bandId]
    );
    res.json(requests);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//band respond to event request
app.patch('/band/request/:eventId', async (req, res) => {
  if (!req.session.band) {
    return res.status(403).json({ error: 'Not logged in' });
  }

  const { eventId } = req.params;
  const { status, band_decision } = req.body;

  if (!status || !['accepted', 'rejected'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    const [bandRows] = await conn.query(
      'SELECT band_id FROM bands WHERE band_name = ?',
      [req.session.band.band_name]
    );
    
    if (bandRows.length === 0) {
      return res.status(403).json({ error: 'Band not found' });
    }
    
    const bandId = bandRows[0].band_id;
    //if accepted = to be done and if rejected = rejected
    if (status === 'accepted'){
      await conn.execute(
        'UPDATE private_events SET status = ?, band_decision = ? WHERE private_event_id = ? AND band_id = ?',
        ['to be done', band_decision || null, eventId, bandId]
      );
      res.json({ message: 'Request accepted' });
    } else if (status === 'rejected') {
      await conn.execute(
        'UPDATE private_events SET status = ?, band_decision = ? WHERE private_event_id = ? AND band_id = ?',
        ['rejected', 'rejected', eventId, bandId]
      );
      res.json({ message: 'Request rejected' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
//band delete rejected event request
app.delete('/band/request/:eventId', async (req, res) => {
  if (!req.session.band) {
    return res.status(403).json({ error: 'Not logged in' });
  }

  try {
    const { eventId } = req.params;
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    const [events] = await conn.query(
      'SELECT status FROM private_events WHERE private_event_id = ? AND band_id = ?',
      [eventId, req.session.band.band_id]
    );
    
    if (events.length === 0) {
      return res.status(404).json({ error: 'Request not found' });
    }
    
    if (events[0].status !== 'rejected') {
      return res.status(400).json({ error: 'Can only delete rejected events' });
    }
    
    await conn.execute(
      'DELETE FROM private_events WHERE private_event_id = ?',
      [eventId]
    );
    
    res.json({ message: 'Request deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
//get band events
app.get('/band/events', async (req, res) => {
  if (!req.session.band) {
    return res.status(403).json({ error: 'Not logged in' });
  }

  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    
    const bandName = req.session.band.band_name;
    const [bandRows] = await conn.query(
      'SELECT band_id FROM bands WHERE band_name = ?',
      [bandName]
    );
    
    if (bandRows.length === 0) {
      return res.json([]);
    }
    
    const bandId = bandRows[0].band_id;
    
    const [publicEvents] = await conn.query(
      `SELECT public_event_id, 'public' as type, 
              event_type, event_datetime as date_time, event_city as city, 
              event_address as address, event_description as description,
              event_lat, event_lon, participants_price, 'confirmed' as status
       FROM public_events
       WHERE band_id = ?
       ORDER BY event_datetime DESC`,
      [bandId]
    );

    const [privateEvents] = await conn.query(
      `SELECT private_event_id, 'private' as type,
              event_type, event_datetime as date_time, event_city as city, 
              event_address as address, status
       FROM private_events
       WHERE band_id = ? AND (status = 'accepted' OR status = 'to be done')
       ORDER BY event_datetime DESC`,
      [bandId]
    );
    const allEvents = [...publicEvents, ...privateEvents];
    res.json(allEvents);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//create band public event
app.post('/band/event', async (req, res) => {
  if (!req.session.band) {
    return res.status(403).json({ error: 'Not logged in' });
  }

  try {
    const {
      event_type,
      event_datetime,
      event_description,
      event_city,
      event_address,
      event_lat,
      event_lon,
      participants_price
    } = req.body;

    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    
    const insertQuery = `
      INSERT INTO public_events (
        band_id,
        event_type,
        event_datetime,
        event_description,
        participants_price,
        event_city,
        event_address,
        event_lat,
        event_lon
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const [result] = await conn.execute(insertQuery, [
      req.session.band.band_id,
      event_type,
      event_datetime,
      event_description || null,
      participants_price !== null ? participants_price : 0,
      event_city || '',
      event_address || '',
      event_lat || null,
      event_lon || null
    ]);
    
    res.json({ message: 'Event created', public_event_id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//update band public event
app.put('/band/event/:eventId', async (req, res) => {
  if (!req.session.band) {
    return res.status(403).json({ error: 'Not logged in' });
  }

  try {
    const { eventId } = req.params;
    const {
      event_type,
      event_datetime,
      event_description,
      event_city,
      event_address,
      event_lat,
      event_lon,
      participants_price
    } = req.body;

    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    
    const updateQuery = `
      UPDATE public_events
      SET event_type = ?,
          event_datetime = ?,
          event_description = ?,
          participants_price = ?,
          event_city = ?,
          event_address = ?,
          event_lat = ?,
          event_lon = ?
      WHERE public_event_id = ? AND band_id = ?
    `;

    const [result] = await conn.execute(updateQuery, [
      event_type,
      event_datetime,
      event_description || '',
      participants_price !== null ? participants_price : 0,
      event_city || '',
      event_address || '',
      event_lat || null,
      event_lon || null,
      eventId,
      req.session.band.band_id
    ]);
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }
    
    res.json({ message: 'Event updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//delete band public event
app.delete('/band/event/:eventId', async (req, res) => {
  if (!req.session.band) {
    return res.status(403).json({ error: 'Not logged in' });
  }

  try {
    const { eventId } = req.params;
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    
    const [result] = await conn.execute(
      'DELETE FROM public_events WHERE public_event_id = ? AND band_id = ?',
      [eventId, req.session.band.band_id]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }
    
    res.json({ message: 'Event deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
//band messages
app.get('/band/messages', async (req, res) => {
  if (!req.session.band) {
    return res.status(403).json({ error: 'Not logged in' });
  }

  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    const [bandRows] = await conn.query(
      'SELECT band_id FROM bands WHERE band_name = ?',
      [req.session.band.band_name]
    );
    
    if (bandRows.length === 0) {
      return res.json([]);
    }
    
    const bandId = bandRows[0].band_id;
    
    const [msgs] = await conn.query(
      `SELECT m.*, pe.event_type, u.firstname as user_firstname
       FROM messages m
       JOIN private_events pe ON m.private_event_id = pe.private_event_id
       LEFT JOIN users u ON m.sender = u.username
       WHERE pe.band_id = ? AND pe.status = 'to be done'
       ORDER BY m.date_time ASC`,
      [bandId]
    );
    
    res.json(msgs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
//get messages for user
app.get('/user/messages', async (req, res) => {
  if (!req.session.user) {
    return res.status(403).json({ error: 'Not logged in' });
  }

  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    
    const [msgs] = await conn.query(
      `SELECT m.*, pe.event_type, b.band_name
       FROM messages m
       JOIN private_events pe ON m.private_event_id = pe.private_event_id
       LEFT JOIN bands b ON pe.band_id = b.band_id
       WHERE pe.user_id = ? AND pe.status = 'to be done'
       ORDER BY m.date_time ASC`,
      [req.session.user.user_id]
    );
    
    res.json(msgs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
//send message as band
app.post('/band/sendMessage', async (req, res) => {
  if (!req.session.band) {
    return res.status(403).json({ error: 'Not logged in' });
  }
  const { private_event_id, message } = req.body;
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    const [event] = await conn.query('SELECT user_id FROM private_events WHERE private_event_id = ? AND band_id = (SELECT band_id FROM bands WHERE band_name = ?)', [private_event_id, req.session.band.band_name]);
    if (event.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }
    
    const [user] = await conn.query('SELECT username FROM users WHERE user_id = ?', [event[0].user_id]);
    await conn.execute(`
      INSERT INTO messages (private_event_id, message, sender, recipient, date_time)
      VALUES (?, ?, ?, ?, NOW())
    `, [private_event_id, message, req.session.band.band_name, user[0].username]);
    
    res.json({ message: 'Message sent' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//reviews for band
app.get('/band/reviews', async (req, res) => {
  if (!req.session.band) {
    return res.status(403).json({ error: 'Not logged in' });
  }

  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    
    const bandName = req.session.band.band_name;
    const [revs] = await conn.query(
      `SELECT r.*, u.firstname as user_firstname, u.user_id
       FROM reviews r
       LEFT JOIN users u ON r.sender = u.firstname
       WHERE r.band_name = ? AND r.status = 'published'
       ORDER BY r.date_time DESC`,
      [bandName]
    );
    res.json(revs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//see band profile visits
app.post('/band/profile/:bandId/visit', async (req, res) => {
  const bandId = parseInt(req.params.bandId);
  if (isNaN(bandId)) {
    return res.status(400).json({ error: 'Invalid band ID' });
  }

  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    const userId = req.session.user ? req.session.user.user_id : null;
    
    await conn.query(
      'INSERT INTO profile_visits (band_id, user_id) VALUES (?, ?)',
      [bandId, userId]
    );
    
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//analytics for band profile visits
app.get('/band/:bandId/analytics', async (req, res) => {
  const bandId = parseInt(req.params.bandId);
  
  if (isNaN(bandId)) {
    return res.status(400).json({ error: 'Invalid band ID' });
  }

  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    
    const [totalVisits] = await conn.query(
      'SELECT COUNT(*) as total FROM profile_visits WHERE band_id = ?',
      [bandId]
    );
    
    const [distinctUsers] = await conn.query(
      'SELECT COUNT(DISTINCT user_id) as distinct_users FROM profile_visits WHERE band_id = ? AND user_id IS NOT NULL',
      [bandId]
    );
    
    res.json({
      totalVisits: totalVisits[0].total,
      distinctRegisteredUsers: distinctUsers[0].distinct_users
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//post review
app.post('/review', async (req, res) => {  
  const { band_name, sender, review, rating } = req.body;
  if (!band_name || !sender || !review || !rating) {
    return res.status(400).json({ 
      error: 'Missing required fields',
      required: ['band_name', 'sender', 'review', 'rating']
    });
  }
  
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    
    //Check the band exists
    const [bands] = await conn.query(
      'SELECT band_name FROM bands WHERE band_name = ?', 
      [band_name]
    );
    
    if (bands.length === 0) {
      return res.status(403).json({ 
        error: 'Band not found'
      });
    }
    await conn.execute(
      `INSERT INTO reviews (band_name, sender, review, rating, status, date_time) 
       VALUES (?, ?, ?, ?, 'pending', NOW())`,
      [band_name, sender, review, rating]
    );
    res.status(201).json({ 
      message: 'Review created',
      data: {
        band_name,
        sender,
        review,
        rating,
        status: 'pending',
        date_time: new Date().toISOString()
      }
    });
    
  } catch (err) {
    res.status(500).json({ error: 'Database error: ' + err.message });
  }
});

//see reviews
app.get('/reviews/:band_name', async (req, res) => {
  const { band_name } = req.params;
  
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    
    let query;
    let params;
    
    if (band_name === 'all') {
      query = `
        SELECT * FROM reviews 
        WHERE status = 'published' 
        ORDER BY date_time DESC
      `;
      params = [];
    } else {
      query = `
        SELECT * FROM reviews 
        WHERE band_name = ? 
        AND status = 'published' 
        ORDER BY date_time DESC
      `;
      params = [band_name];
    }
    
    const [reviews] = await conn.query(query, params);
    if (reviews.length === 0) {
      return res.status(403).json({ 
        message: 'No published reviews found' 
      });
    }
    
    res.status(200).json(reviews);
  } catch (err) {
    res.status(500).json({ error: 'Database error: ' + err.message });
  }
});
//Put Review Status
app.put('/reviewStatus/:review_id/:status', async (req, res) => {
  const { review_id, status } = req.params;
  if (status !== 'published' && status !== 'pending') {
    return res.status(406).json({ 
      error: 'Status must be either "published" or "pending"' 
    });
  }
  
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    const [reviews] = await conn.query(
      'SELECT * FROM reviews WHERE review_id = ?',
      [review_id]
    );
    
    if (reviews.length === 0) {
      return res.status(403).json({ 
        error: 'Review not found' 
      });
    }
    await conn.query(
      'UPDATE reviews SET status = ? WHERE review_id = ?',
      [status, review_id]
    );
    
    res.status(200).json({ 
      message: `Review status updated to ${status}`,
      review_id,
      status
    });
    
  } catch (err) {
    res.status(500).json({ error: 'Database error: ' + err.message });
  }
});

//Delete Review
app.delete('/reviewDeletion/:review_id', async (req, res) => {
  const { review_id } = req.params;
  
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    const [reviews] = await conn.query(
      'SELECT * FROM reviews WHERE review_id = ?',
      [review_id]
    );
    
    if (reviews.length === 0) {
      return res.status(403).json({ 
        error: 'Review not found' 
      });
    }
    await conn.query(
      'DELETE FROM reviews WHERE review_id = ?',
      [review_id]
    );
    
    res.status(200).json({ 
      message: 'Review deleted successfully',
      review_id
    });
    
  } catch (err) {
    res.status(500).json({ error: 'Database error: ' + err.message });
  }
});

//public events sorted by distance
app.get('/user/publicEvents', async (req, res) => {
  const { lat, lon } = req.query;
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    const [rows] = await conn.query(`
      SELECT pe.*, b.band_name,
      (6371 * acos(cos(radians(?)) * cos(radians(event_lat)) * cos(radians(event_lon) - radians(?)) + sin(radians(?)) * sin(radians(event_lat)))) AS distance
      FROM public_events pe
      JOIN bands b ON pe.band_id = b.band_id
      ORDER BY distance ASC
    `, [lat, lon, lat]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//users private events
app.get('/user/privateEvents', async (req, res) => {
  if (!req.session.user) {
    return res.status(403).json({ error: 'Not logged in' });
  }
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    const [rows] = await conn.query(`
      SELECT pe.*, b.band_name
      FROM private_events pe
      JOIN bands b ON pe.band_id = b.band_id
      WHERE pe.user_id = ?
      ORDER BY pe.event_datetime DESC
    `, [req.session.user.user_id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//band availability
app.get('/band/:bandId/availability', async (req, res) => {
  const { bandId } = req.params;
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    const [publicEvents] = await conn.query(`
      SELECT event_datetime, event_type, NULL as status FROM public_events WHERE band_id = ?
    `, [bandId]);
    const [privateEvents] = await conn.query(`
      SELECT event_datetime, event_type, status FROM private_events WHERE band_id = ? AND band_decision = 'accepted'
    `, [bandId]);
    res.json([...publicEvents, ...privateEvents]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//request private event
app.post('/user/requestPrivateEvent', async (req, res) => {
  if (!req.session.user) {
    return res.status(403).json({ error: 'Not logged in' });
  }
  const { band_id, event_type, event_datetime, event_description, event_city, event_address, event_lat, event_lon } = req.body;
  let price = 500;
  const eventTypeLower = event_type.toLowerCase();
  if (eventTypeLower.includes('baptism')) {
    price = 700;
  } else if (eventTypeLower.includes('wedding')) {
    price = 1000;
  } else if (eventTypeLower.includes('party')) {
    price = 500;
  }
  
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    await conn.execute(`
      INSERT INTO private_events (band_id, user_id, event_type, event_datetime, event_description, event_city, event_address, event_lat, event_lon, price, status, band_decision)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'requested', '')
    `, [band_id, req.session.user.user_id, event_type, event_datetime, event_description, event_city, event_address, event_lat, event_lon, price]);
    res.json({ message: 'Request submitted', price: price });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//to be done events for user
app.get('/user/toBeDoneEvents', async (req, res) => {
  if (!req.session.user) {
    return res.status(403).json({ error: 'Not logged in' });
  }
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    const [rows] = await conn.query(`
      SELECT pe.*, b.band_name
      FROM private_events pe
      JOIN bands b ON pe.band_id = b.band_id
      WHERE pe.user_id = ? AND pe.status = 'to be done'
    `, [req.session.user.user_id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//send message as user
app.post('/user/sendMessage', async (req, res) => {
  if (!req.session.user) {
    return res.status(403).json({ error: 'Not logged in' });
  }
  const { private_event_id, message } = req.body;
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    const [event] = await conn.query('SELECT pe.band_id FROM private_events pe JOIN bands b ON pe.band_id = b.band_id WHERE pe.private_event_id = ? AND pe.user_id = ?', [private_event_id, req.session.user.user_id]);
    if (event.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }
    const [band] = await conn.query('SELECT username FROM bands WHERE band_id = ?', [event[0].band_id]);
    await conn.execute(`
      INSERT INTO messages (private_event_id, message, sender, recipient, date_time)
      VALUES (?, ?, ?, ?, NOW())
    `, [private_event_id, message, req.session.user.username, band[0].username]);
    res.json({ message: 'Message sent' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//mark private event as done
app.put('/user/privateEvent/:event_id/done', async (req, res) => {
  if (!req.session.user) {
    return res.status(403).json({ error: 'Not logged in' });
  }
  const { event_id } = req.params;
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    const [events] = await conn.query(
      'SELECT * FROM private_events WHERE private_event_id = ? AND user_id = ?',
      [event_id, req.session.user.user_id]
    );
    
    if (events.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }
    
    if (events[0].status !== 'to be done') {
      return res.status(400).json({ error: 'Event is not in "to be done" status' });
    }
    
    await conn.query(
      'UPDATE private_events SET status = "done" WHERE private_event_id = ?',
      [event_id]
    );
  
    res.json({ message: 'Event marked as done' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//delete rejected private event
app.delete('/user/privateEvent/:event_id', async (req, res) => {
  if (!req.session.user) {
    return res.status(403).json({ error: 'Not logged in' });
  }
  const { event_id } = req.params;
  try {
    const conn = await getConnection();
    await conn.query('USE HY359_2025');
    const [events] = await conn.query(
      'SELECT * FROM private_events WHERE private_event_id = ? AND user_id = ?',
      [event_id, req.session.user.user_id]
    );
    
    if (events.length === 0) {
      return res.status(404).json({ error: 'Event not found' });
    }
    if (events[0].status !== 'rejected') {
      return res.status(400).json({ error: 'Can only delete rejected events' });
    }
    await conn.query(
      'DELETE FROM private_events WHERE private_event_id = ?',
      [event_id]
    );
    res.json({ message: 'Event deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin login
app.post('/admin/login', async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Missing username or password' });
  }

  try {
    const users = await getUserByCredentials(username, password);
    if (users.length === 0) {
      return res.status(403).json({ error: 'Invalid credentials' });
    }
    if (username === 'admin') {
      req.session.admin = { username: 'admin', role: 'administrator' };
      return res.status(200).json({ 
        message: 'Admin logged in successfully',
        admin: { username: 'admin', role: 'administrator' }
      });
    }
    
    res.status(403).json({ error: 'Not an admin user' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//check if admin is logged in
app.get('/admin/isLoggedIn', (req, res) => {
  if (!req.session.admin) {
    return res.status(403).json({ error: 'Not logged in as admin' });
  }
  res.json(req.session.admin);
});
app.post('/admin/logout', (req, res) => {
  req.session.admin = null;
  res.json({ message: 'Admin logged out successfully' });
});

//get all reviews 
app.get('/admin/reviews', async (req, res) => {
  if (!req.session.admin) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  
  try {
    const reviews = await getAllReviewsAdmin();
    res.json(reviews);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//approve or reject 
app.put('/admin/reviews/:review_id/:action', async (req, res) => {
  const { review_id, action } = req.params;
  
  if (action !== 'approve' && action !== 'reject') {
    return res.status(400).json({ error: 'Action must be approve or reject' });
  }
  
  try {
    const status = action === 'approve' ? 'published' : 'rejected';
    const result = await updateReviewStatus(review_id, status);
    
    if (!result.success) {
      return res.status(404).json({ error: result.message });
    }
    
    res.json({ message: result.message, review_id, action });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

//delete user only admin
app.delete('/admin/users/:username', async (req, res) => {
  const { username } = req.params;
  
  try {
    const result = await deleteUser(username);
    res.json({ message: result, username });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get statistics
app.get('/admin/statistics', async (req, res) => {
  if (!req.session.admin) {
    return res.status(403).json({ error: 'Admin access required' });
  }
  
  try {
    const stats = await getStatistics();
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
//ai endpoint
app.post('/generate', async (req, res) => {
  const { prompt } = req.body;
  if (!prompt || prompt.trim() === '') {
    return res.status(400).json({ error: 'Prompt is required' });
  }
  
  try {
    const completion = await ai.chat.completions.create({
      model: 'llama3.1-8b',
      messages: [{ role: 'user', content: prompt }],
    });
    
    res.json({ text: completion.choices[0].message.content });
  } catch (error) {
    res.status(500).json({ error: 'Failed to generate content' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});