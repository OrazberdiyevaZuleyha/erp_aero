const { Sequelize } = require('sequelize');
const dotenv = require('dotenv');
dotenv.config();

const sequelize = new Sequelize(
  process.env.DATABASE_NAME,
  process.env.DATABASE_USER,
  process.env.DATABASE_PASSWORD,
  {
    host: process.env.DATABASE_HOST,
    port: process.env.DATABASE_PORT || 3306,
    dialect: 'mysql',
    logging: false,
  }
);

const User = require('./user')(sequelize);
const File = require('./file')(sequelize);
const RefreshToken = require('./refreshToken')(sequelize);
const RevokedToken = require('./revokedToken')(sequelize);

User.hasMany(File, { foreignKey: 'ownerId' });
File.belongsTo(User, { foreignKey: 'ownerId' });
User.hasMany(RefreshToken, { foreignKey: 'userId' });

module.exports = { sequelize, User, File, RefreshToken, RevokedToken };
