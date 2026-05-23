import jwt from 'jsonwebtoken';

const jwtAuthMiddleware = (req, res, next) => {
    
    //extrat the jwt token form header
    const authorization = req.headers.authorization;
    if(!authorization) return res.status(401).json({error: 'unauthorized'});
    
    const token = authorization.split(' ')[1];
    if(!token) return res.status(401).json({error: 'unauthorized'});
    try{
        //verfiy the jwt token
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        //attach user information to the request object 
        req.user = decoded;
        next();
    }catch(err){
        console.error(err);
        res.status(401).json({error: 'Invalid token'});
    }
    
}

//function to generate jwt token
const generateToken = (userData) => {
    //generate a new token using user data 
    return jwt.sign(userData, process.env.JWT_SECRET, {expiresIn: '30d'});
}

export { jwtAuthMiddleware, generateToken };
