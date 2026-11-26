const { PORT, FRONTEND_DIR } = require('./config/env');
const app = require('./app');

app.listen(PORT, () => {
  console.log(`ADNSU Course Registration: http://localhost:${PORT}`);
  console.log(`Frontend: ${FRONTEND_DIR}`);
});
