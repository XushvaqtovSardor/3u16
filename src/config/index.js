import "dotenv/config";
const config={
    port:process.env.PORT || 3000,
    database: {
        url:process.env.DB_URL
    },
    jwt:{
        accessSecret:process.env.JWT_ACCESS_SECRET || 'jwt_secret_access',
        refreshSecret:process.env.JWT_REFRESH_SECRET,
        accessExpires: process.env.ACCESS_EXPIRE,
        refreshExpires:process.env.REFRESH_EXPIRE
    }
    
}
export default config