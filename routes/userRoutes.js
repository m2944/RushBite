import express from 'express';
const router = express.Router();
import { user } from './../models/user.js';
import { jwtAuthMiddleware, generateToken } from '../jwt.js';


router.post('/signup', async (req, res) => { 
    try{ 
        // Always extract only the properties you intend to populate.
        // This stops malicious users from manually injecting `{ "role": "admin" }` in the POST body.
        const { name, age, email, mobile, address, password } = req.body;
        
        // Check if the user already exists 
        const existingUser = await user.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: 'User with this email already exists' });
        }

        // create new user document using the mongoose model
        const newUser = new user({
            name, 
            age, 
            email, 
            mobile, 
            address, 
            password
            // Do not pass `role` here unless handled carefully, it defaults to 'buyer'
        }); 

        // save the new user to the database 
        const response = await newUser.save();
        console.log('new user data saved');

        const payload = {
            id: response.id,
            role: response.role // Including role in payload is a common best practice
        }
        console.log(JSON.stringify(payload));
        
        // Generate Token
        const token = generateToken(payload);
        console.log("Token is: ", token);

        res.status(200).json({response, token}); 
    }
    catch(err){   
        console.error(err); 
        res.status(500).json({error: 'Internal server error'});
    }
})

// login route 
router.post('/login', async (req, res) => {
    try{
        // For a Food App, login should use `email`
        const {email, password} = req.body;
        
        // find the user by email
        const userData = await user.findOne({ email: email });

        // if user does not exist or pass does not match, return error 
        if ( !userData || !(await userData.comparePassword(password)) ){
            return res.status(401).json({error: 'invalid email or password'});
        }

        // correct user and pass, generating token
        const payload = {
            id: userData.id,
            role: userData.role
        } 
        
        const token = generateToken(payload);
        // return token as response 
        res.status(200).json({ message: "Login successful!", token });

    }catch(err){
        console.error(err);
        res.status(500).json({error: 'Internal server error'});
    }
});

//update operation, put
router.put('/profile/password', jwtAuthMiddleware, async (req, res) => { 
    try{
        const userId = req.user.id; //extract the id from the token 
        const {currentPassword, newPassword} = req.body; //Extract current and new passwords from request body 

        //Find the user by the userid 
        const userData = await user.findById(userId);

         //if pass does not match, return error 
        if ( !(await userData.comparePassword(currentPassword)) ){
            return res.status(401).json({error: 'invalid username or password'});
        }

        //Update the user's password 
        userData.password = newPassword;
        await userData.save();


        console.log('password updated');
        res.status(200).json({message: 'password updated'});
    }catch(err){
        console.log(err); 
        res.status(500).json({error: 'internal server error'}); 
    }
})

export default router;