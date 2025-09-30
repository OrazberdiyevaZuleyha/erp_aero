const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const RefreshToken = sequelize.define('RefreshToken', {
    id: { type: DataTypes.UUID, primaryKey: true },
    userId: { type: DataTypes.STRING, allowNull: false },
    jti: { type: DataTypes.STRING, allowNull: false },
    deviceInfo: { type: DataTypes.STRING },
    ip: { type: DataTypes.STRING },
    revoked: { type: DataTypes.BOOLEAN, defaultValue: false },
    expiresAt: { type: DataTypes.DATE, allowNull: false },
  }, {
    tableName: 'refresh_tokens',
    timestamps: true,
  });

  return RefreshToken;
};
