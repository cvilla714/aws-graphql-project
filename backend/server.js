const createApp = require('./app');
const pool = require('./db/pool');
const storage = require('./storage');

const PORT = process.env.PORT || 4000;
const app = createApp({ pool, storage });

app.listen(PORT, () => console.log(`🚀 Server ready at http://localhost:${PORT}/graphql`));

module.exports = app;
