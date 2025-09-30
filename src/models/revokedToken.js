const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const RevokedToken = sequelize.define('RevokedToken', {
    id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
    userId: { type: DataTypes.STRING, allowNull: false },
    token: { type: DataTypes.TEXT, allowNull: false },
    revokedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  }, {
    tableName: 'revoked_tokens',
    timestamps: true,
  });

  return RevokedToken;
};
