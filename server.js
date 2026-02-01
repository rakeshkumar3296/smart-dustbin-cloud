// Node.js Server for ESP32 Smart Dustbin Data
// Install: npm install express cors body-parser fs

const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static('public'));  // Serve HTML dashboard

// In-memory storage (you can use MongoDB/MySQL for persistence)
let bins = [
  // Ward 01
  {ward:"Ward_01",bin_id:"BIN_04SHE_01",area:"Sherpur",lat:null,lng:null,type:"Dry",capacity:360,fill:65},
  {ward:"Ward_01",bin_id:"BIN_04SHE_05",area:"Sherpur",lat:null,lng:null,type:"Wet",capacity:360,fill:82},

  // Ward 02
  {ward:"Ward_02",bin_id:"BIN_04ADA_01",area:"Adarsh Nagar",lat:null,lng:null,type:"Dry",capacity:360,fill:55},
  {ward:"Ward_02",bin_id:"BIN_04ADA_10",area:"Adarsh Nagar",lat:null,lng:null,type:"Mixed",capacity:360,fill:91},

  // Ward 03
  {ward:"Ward_03",bin_id:"BIN_04SOL_03",area:"Solanipuram",lat:null,lng:null,type:"Dry",capacity:360,fill:48},
  {ward:"Ward_03",bin_id:"BIN_04SOL_09",area:"Solanipuram",lat:null,lng:null,type:"Mixed",capacity:360,fill:77},

  // Ward 04 (WITH REAL-TIME DATA FROM ESP32)
  {ward:"Ward_04",bin_id:"BIN_04KHA_01",area:"Khanjarpur",lat:29.8629,lng:77.90758,type:"Dry",capacity:360,fill:52},
  {ward:"Ward_04",bin_id:"BIN_04KHA_02",area:"Khanjarpur",lat:29.8643,lng:77.90875,type:"Dry",capacity:360,fill:55},
  {ward:"Ward_04",bin_id:"BIN_04KHA_03",area:"Khanjarpur",lat:29.86622,lng:77.90957,type:"Dry",capacity:360,fill:48},
  {ward:"Ward_04",bin_id:"BIN_04KHA_04",area:"Khanjarpur",lat:29.86696,lng:77.90777,type:"Dry",capacity:360,fill:66},
  {ward:"Ward_04",bin_id:"BIN_04KHA_05",area:"Khanjarpur",lat:29.86766,lng:77.90586,type:"Wet",capacity:360,fill:88},
  {ward:"Ward_04",bin_id:"BIN_04KHA_06",area:"Khanjarpur",lat:29.86762,lng:77.90381,type:"Wet",capacity:360,fill:91},
  {ward:"Ward_04",bin_id:"BIN_04KHA_07",area:"Khanjarpur",lat:29.86764,lng:77.90230,type:"Wet",capacity:360,fill:79},
  {ward:"Ward_04",bin_id:"BIN_04KHA_08",area:"Khanjarpur",lat:29.86599,lng:77.90510,type:"Mixed",capacity:360,fill:60},
  {ward:"Ward_04",bin_id:"BIN_04KHA_09",area:"Khanjarpur",lat:29.86648,lng:77.90681,type:"Mixed",capacity:360,fill:83},
  {ward:"Ward_04",bin_id:"BIN_04KHA_10",area:"Khanjarpur",lat:29.86470,lng:77.90618,type:"Mixed",capacity:360,fill:0},

  // Ward 05
  {ward:"Ward_05",bin_id:"BIN_04CBR_01",area:"CBRI",lat:null,lng:null,type:"Dry",capacity:360,fill:39},
  {ward:"Ward_05",bin_id:"BIN_04CBR_02",area:"CBRI",lat:null,lng:null,type:"Mixed",capacity:360,fill:67},
  // Ward 06
  {ward:"Ward_06",bin_id:"BIN_04IIT_01",area:"IIT Roorkee",lat:null,lng:null,type:"Dry",capacity:360,fill:58}
];

// ==================== API ENDPOINTS ====================

// GET all bins data
app.get('/api/bins', (req, res) => {
  res.json({
    success: true,
    count: bins.length,
    data: bins
  });
});

// POST - Update bin data from ESP32
app.post('/update-bin', (req, res) => {
  const { bin_id, ward, area, lat, lng, fill, timestamp } = req.body;
  
  console.log('\n📥 Received data from ESP32:');
  console.log('Bin ID:', bin_id);
  console.log('Fill Level:', fill + '%');
  console.log('Timestamp:', new Date(timestamp * 1000).toLocaleString());
  
  // Find and update the bin
  const binIndex = bins.findIndex(b => b.bin_id === bin_id);
  
  if (binIndex !== -1) {
    // Update existing bin
    bins[binIndex].fill = fill;
    bins[binIndex].lat = lat;
    bins[binIndex].lng = lng;
    bins[binIndex].lastUpdate = new Date();
    
    console.log('✓ Bin updated successfully!');
    
    // Check if bin is full
    if (fill > 90) {
      console.log('🔴 ALERT: Bin is FULL! Immediate collection required.');
    } else if (fill > 70) {
      console.log('🟠 WARNING: Bin is filling up.');
    }
    
    res.json({
      success: true,
      message: 'Bin data updated successfully',
      bin_id: bin_id,
      fill: fill,
      status: fill > 90 ? 'FULL' : fill > 50 ? 'WARNING' : 'NORMAL'
    });
  } else {
    // Bin not found - add new bin
    bins.push({
      ward: ward,
      bin_id: bin_id,
      area: area,
      lat: lat,
      lng: lng,
      type: "Dry",
      capacity: 360,
      fill: fill,
      lastUpdate: new Date()
    });
    
    console.log('✓ New bin added to system!');
    
    res.json({
      success: true,
      message: 'New bin added successfully',
      bin_id: bin_id,
      fill: fill
    });
  }
});

// GET specific bin data
app.get('/api/bin/:bin_id', (req, res) => {
  const bin = bins.find(b => b.bin_id === req.params.bin_id);
  
  if (bin) {
    res.json({
      success: true,
      data: bin
    });
  } else {
    res.status(404).json({
      success: false,
      message: 'Bin not found'
    });
  }
});

// GET bins by ward
app.get('/api/ward/:ward_name', (req, res) => {
  const wardBins = bins.filter(b => b.ward === req.params.ward_name);
  
  res.json({
    success: true,
    count: wardBins.length,
    data: wardBins
  });
});

// GET statistics
app.get('/api/stats', (req, res) => {
  const totalBins = bins.length;
  const fullBins = bins.filter(b => b.fill > 90).length;
  const warningBins = bins.filter(b => b.fill > 50 && b.fill <= 90).length;
  const normalBins = bins.filter(b => b.fill <= 50).length;
  const wards = [...new Set(bins.map(b => b.ward))];
  
  res.json({
    success: true,
    stats: {
      totalBins,
      fullBins,
      warningBins,
      normalBins,
      totalWards: wards.length,
      wards: wards,
      averageFill: (bins.reduce((sum, b) => sum + b.fill, 0) / totalBins).toFixed(1)
    }
  });
});

// ==================== SERVER START ====================

app.listen(PORT, '0.0.0.0', () => {
  console.log('\n╔════════════════════════════════════════════╗');
  console.log('║  Smart Dustbin Server is Running! 🚀     ║');
  console.log('╚════════════════════════════════════════════╝');
  console.log('\n📡 Server URL: http://localhost:' + PORT);
  console.log('📊 Dashboard: http://localhost:' + PORT + '/dashboard.html');
  console.log('🔌 API Endpoint: http://localhost:' + PORT + '/update-bin');
  console.log('\n💡 Waiting for ESP32 data...\n');
  
  // Get local IP address
  const os = require('os');
  const networkInterfaces = os.networkInterfaces();
  console.log('🌐 Local IP Addresses:');
  Object.keys(networkInterfaces).forEach(interfaceName => {
    networkInterfaces[interfaceName].forEach(interface => {
      if (interface.family === 'IPv4' && !interface.internal) {
        console.log('   - ' + interface.address);
      }
    });
  });
  console.log('\n');
});

// Save data periodically (optional)
setInterval(() => {
  const dataToSave = {
    timestamp: new Date(),
    bins: bins
  };
  
  fs.writeFileSync(
    path.join(__dirname, 'bin_data_backup.json'),
    JSON.stringify(dataToSave, null, 2)
  );
}, 60000); // Save every minute
