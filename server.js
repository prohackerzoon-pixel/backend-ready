const express = require('express');
const cors = require('cors');
require('./database/db');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/', (req, res) => res.json({ status: 'NovaTrust Finance API running', version: '1.0.0' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/deposits', require('./routes/deposits'));
app.use('/api/transfers', require('./routes/transfers'));
app.use('/api/withdrawals', require('./routes/withdrawals'));
app.use('/api/transactions', require('./routes/transactions'));
app.use('/api/notifications', require('./routes/notifications'));
app.use('/api/kyc', require('./routes/kyc'));
app.use('/api/cards', require('./routes/cards'));
app.use('/api/loans', require('./routes/loans'));
app.use('/api/irs', require('./routes/irs'));
app.use('/api/support', require('./routes/support'));
app.use('/api/savings', require('./routes/savings'));
app.use('/api/admin/auth', require('./routes/adminAuth'));
app.use('/api/admin', require('./routes/admin'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`✅ NovaTrust Finance running on port ${PORT}`));
