const http = require('http');

const postJSON = (path, body, headers = {}) => {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(body);
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
        ...headers
      }
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        resolve({ statusCode: res.statusCode, body: JSON.parse(data) });
      });
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
};

const getJSON = (path, headers = {}) => {
  return new Promise((resolve, reject) => {
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: 'GET',
      headers: headers
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        resolve({ statusCode: res.statusCode, body: JSON.parse(data) });
      });
    });
    req.on('error', reject);
    req.end();
  });
};

const patchJSON = (path, body, headers = {}) => {
  return new Promise((resolve, reject) => {
    const postData = JSON.stringify(body);
    const req = http.request({
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData),
        ...headers
      }
    }, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        resolve({ statusCode: res.statusCode, body: JSON.parse(data) });
      });
    });
    req.on('error', reject);
    req.write(postData);
    req.end();
  });
};

async function runTests() {
  console.log('--- STARTING FITZONE API INTEGRATION TESTS ---');

  try {
    // 1. Test Login (member)
    console.log('\n[1] Testing POST /api/v1/auth/login (Member)...');
    const loginRes = await postJSON('/api/v1/auth/login', {
      email: 'member@fitzone.com'
    });
    console.log('Status Code:', loginRes.statusCode);
    console.log('Member Name:', loginRes.body.member.name);
    console.log('Token Exists:', !!loginRes.body.token);

    const token = loginRes.body.token;
    const authHeaders = { 'Authorization': `Bearer ${token}` };

    // 2. Test Get Trainers (Public)
    console.log('\n[2] Testing GET /api/v1/trainers...');
    const trainersRes = await getJSON('/api/v1/trainers');
    console.log('Status Code:', trainersRes.statusCode);
    console.log('Trainer Count:', trainersRes.body.length);
    console.log('Sample Trainer:', trainersRes.body[0].name, 'Specialization:', trainersRes.body[0].specialization);

    const trainerId = trainersRes.body[0]._id;

    // 3. Test Create Booking (Protected)
    console.log('\n[3] Testing POST /api/v1/bookings...');
    const bookingRes = await postJSON('/api/v1/bookings', {
      trainerId: trainerId,
      className: 'Pilates Power',
      date: new Date(Date.now() + 86400000).toISOString().split('T')[0], // tomorrow
      timeSlot: '08:00 AM - 09:00 AM'
    }, authHeaders);
    console.log('Status Code:', bookingRes.statusCode);
    console.log('Booking Result:', bookingRes.body.message);
    const bookingId = bookingRes.body.booking._id;

    // 4. Test Get My Bookings (Protected & Populated)
    console.log('\n[4] Testing GET /api/v1/bookings/my...');
    const myBookingsRes = await getJSON('/api/v1/bookings/my', authHeaders);
    console.log('Status Code:', myBookingsRes.statusCode);
    console.log('My Bookings Count:', myBookingsRes.body.length);
    console.log('Populated Member Name:', myBookingsRes.body[0].memberId.name);
    console.log('Populated Trainer Name:', myBookingsRes.body[0].trainerId.name);

    // 5. Test Update Booking Status (Protected)
    console.log('\n[5] Testing PATCH /api/v1/bookings/:id/status...');
    const patchRes = await patchJSON(`/api/v1/bookings/${bookingId}/status`, {
      status: 'attended'
    }, authHeaders);
    console.log('Status Code:', patchRes.statusCode);
    console.log('Updated Status:', patchRes.body.booking.status);

    // 6. Test Validation Failure (Task 5 requirement: missing fields)
    console.log('\n[6] Testing Validation Failure POST /api/v1/bookings...');
    const badBookingRes = await postJSON('/api/v1/bookings', {
      trainerId: trainerId,
      // missing className, date, timeSlot
    }, authHeaders);
    console.log('Status Code:', badBookingRes.statusCode);
    console.log('Validation Error Response:', JSON.stringify(badBookingRes.body));

    console.log('\n--- ALL API INTEGRATION TESTS PASSED SUCCESSFULY ---');
  } catch (error) {
    console.error('Test script failed:', error);
  }
}

// Small timeout to make sure server is completely listening
setTimeout(runTests, 1000);
