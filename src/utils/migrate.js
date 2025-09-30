const { sequelize } = require('../models');

async function migrate(){
  try{
    await sequelize.authenticate();
    await sequelize.sync({ alter: true });
    console.log('Migration done');
    process.exit(0);
  }catch(err){
    console.error('Migration failed', err);
    process.exit(1);
  }
}

migrate();
