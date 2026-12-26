import createApp from './app.js';
import pool from './db/pool.js';
import storage from './storage.js';

const PORT = process.env.PORT || 4000;
const app = createApp({ pool, storage });

app.listen(PORT, () => console.log(`🚀 Server ready at http://localhost:${PORT}/graphql`));

export default app;
