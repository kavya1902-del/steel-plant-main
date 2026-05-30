const http = require('http');

function makeRequest(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, data: JSON.parse(data) });
        } catch (e) {
          resolve({ status: res.statusCode, data: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

async function runTests() {
  console.log('Starting API Tests...\n');

  try {
    // Test 1: Get all conveyors
    console.log('Test 1: GET /api/conveyors');
    let result = await makeRequest('GET', '/api/conveyors');
    console.log(`Status: ${result.status}`);
    console.log(`Conveyors found: ${result.data.data.length}\n`);

    // Test 2: Get dashboard summary
    console.log('Test 2: GET /api/conveyors/dashboard/summary');
    result = await makeRequest('GET', '/api/conveyors/dashboard/summary');
    console.log(`Status: ${result.status}`);
    console.log(`Summary:`, result.data.data, '\n');

    // Test 3: Add sensor reading (normal)
    console.log('Test 3: POST /api/conveyors/readings (normal data)');
    result = await makeRequest('POST', '/api/conveyors/readings', {
      conveyor_id: 'CV-101',
      speed: 2.4,
      load_value: 65,
      vibration: 3.2,
      temperature: 58,
      motor_current: 42
    });
    console.log(`Status: ${result.status}`);
    console.log(`Health Score: ${result.data.data.health_score}`);
    console.log(`Status: ${result.data.data.status}`);
    console.log(`Alerts: ${result.data.data.alerts.length}\n`);

    // Test 4: Add sensor reading (abnormal)
    console.log('Test 4: POST /api/conveyors/readings (abnormal data)');
    result = await makeRequest('POST', '/api/conveyors/readings', {
      conveyor_id: 'CV-102',
      speed: 1.1,
      load_value: 88,
      vibration: 7.5,
      temperature: 82,
      motor_current: 61
    });
    console.log(`Status: ${result.status}`);
    console.log(`Health Score: ${result.data.data.health_score}`);
    console.log(`Status: ${result.data.data.status}`);
    console.log(`Alerts generated: ${result.data.data.alerts.length}`);
    if (result.data.data.alerts.length > 0) {
      result.data.data.alerts.forEach(alert => {
        console.log(`  - ${alert.alert_type} (${alert.severity})`);
      });
    }
    console.log();

    // Test 5: Get active alerts
    console.log('Test 5: GET /api/conveyors/alerts/active');
    result = await makeRequest('GET', '/api/conveyors/alerts/active');
    console.log(`Status: ${result.status}`);
    console.log(`Active alerts: ${result.data.data.length}\n`);

    // Test 6: Simulate one conveyor
    console.log('Test 6: POST /api/conveyors/CV-103/simulate');
    result = await makeRequest('POST', '/api/conveyors/CV-103/simulate');
    console.log(`Status: ${result.status}`);
    console.log(`Health Score: ${result.data.data.health_score}`);
    console.log(`Status: ${result.data.data.status}\n`);

    // Test 7: Get conveyor readings
    console.log('Test 7: GET /api/conveyors/CV-101/readings');
    result = await makeRequest('GET', '/api/conveyors/CV-101/readings');
    console.log(`Status: ${result.status}`);
    console.log(`Readings found: ${result.data.data.length}\n`);

    // Test 8: Get health trend
    console.log('Test 8: GET /api/conveyors/CV-101/trend');
    result = await makeRequest('GET', '/api/conveyors/CV-101/trend');
    console.log(`Status: ${result.status}`);
    console.log(`Trend data points: ${result.data.data.length}\n`);

    // Test 9: Final dashboard summary
    console.log('Test 9: Final Dashboard Summary');
    result = await makeRequest('GET', '/api/conveyors/dashboard/summary');
    console.log(`Status: ${result.status}`);
    console.log('Summary:', result.data.data, '\n');

    console.log('✓ All tests completed successfully!');
  } catch (error) {
    console.error('Test failed:', error.message);
  }
}

runTests();
