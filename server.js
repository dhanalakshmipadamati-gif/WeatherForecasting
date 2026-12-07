require('dotenv').config();
const app = require('./app');

const PORT = process.env.PORT || 3100;

app.listen(PORT, () => {
  console.log(`Weather Forecast server running at http://localhost:${PORT}`);
});
