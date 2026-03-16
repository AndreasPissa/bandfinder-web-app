const mysql = require('mysql2/promise');

let connection;

async function getConnection() {
  if (!connection) {
    connection = await mysql.createConnection({
      host: "localhost",
      port: 3306,
      user: "root",
      password: "",
      database: "HY359_2025",
    });
    console.log('MySQL connection established.');
  }
  return connection;
}

// get all reviews
async function getAllReviewsAdmin() {
  try {
    const conn = await getConnection();
    const [rows] = await conn.query('SELECT * FROM reviews ORDER BY date_time DESC');
    return rows;
  } catch (err) {
    throw new Error('DB error: ' + err.message);
  }
}

//get statistics for google charts
async function getStatistics() {
  try {
    const conn = await getConnection();
    //number of bands per city
    const [bandsPerCity] = await conn.query(`
      SELECT band_city, COUNT(*) as count 
      FROM bands 
      GROUP BY band_city 
      ORDER BY count DESC
    `);
    //number of public and private events
    const [publicEventsCount] = await conn.query(`
      SELECT COUNT(*) as count FROM public_events
    `);
    
    const [privateEventsCount] = await conn.query(`
      SELECT COUNT(*) as count FROM private_events
    `);
    
    //number of users and bands
    const [usersCount] = await conn.query(`
      SELECT COUNT(*) as count FROM users
    `);
    
    const [bandsCount] = await conn.query(`
      SELECT COUNT(*) as count FROM bands
    `);
    
    //revenue calculation (15% commission on done private events)
    const [revenueData] = await conn.query(`
      SELECT SUM(price * 0.15) as total_revenue 
      FROM private_events 
      WHERE status = 'done'
    `);
    
    return {
      bandsPerCity: bandsPerCity,
      eventsCount: {
        public: publicEventsCount[0].count,
        private: privateEventsCount[0].count
      },
      usersCount: usersCount[0].count,
      bandsCount: bandsCount[0].count,
      revenue: revenueData[0].total_revenue || 0
    };
  } catch (err) {
    throw new Error('DB error: ' + err.message);
  }
}

//update review statues
async function updateReviewStatus(review_id, status) {
  try {
    const conn = await getConnection();
    
    //delete review if rejected
    if (status === 'rejected') {
      const [result] = await conn.execute(
        'DELETE FROM reviews WHERE review_id = ?',
        [review_id]
      );
      
      if (result.affectedRows === 0) {
        return { success: false, message: 'Review not found' };
      }
      
      return { success: true, message: 'Review rejected and deleted' };
    }
    
    //approve review
    const [result] = await conn.execute(
      'UPDATE reviews SET status = ? WHERE review_id = ?',
      ['published', review_id]
    );
    
    if (result.affectedRows === 0) {
      return { success: false, message: 'Review not found' };
    }
    
    return { success: true, message: 'Review approved' };
  } catch (err) {
    throw new Error('DB error: ' + err.message);
  }
}

module.exports = {
  getAllReviewsAdmin,
  getStatistics,
  updateReviewStatus
};
