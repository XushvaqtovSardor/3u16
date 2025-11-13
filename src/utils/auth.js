export const createAccessToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.ACCESS_EXPIRE,
  });
};
export const createRefreshToken = (payload) => {
  return jwt.sign(payload, process.env.JWT_REFRESH,{expiresIn:con});
};
