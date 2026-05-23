user.js
order.js
food.js

foodRoutes.js
userRoutes.js 

db.js 
jwt.js

server.js 



explanation:

user.js file
imported mongoose because it is a driver that connects this schema to mongodb 
imported bcryct because it will be helpful in hashing password later on 
then we have the user schema 

some things we would be using thourghout 
type string means enter all the alphabets and number, small capital.
requied true means you cannot move forwards if not entered the field 
trim true is the spaces getting removed from the initial and last of the entered string or number, it happens if the user copy paste their email, and it can lead to mis match in the database. "xyz" is diff from " xyz " in data base
type number is only number can be entered no alpha
unique true