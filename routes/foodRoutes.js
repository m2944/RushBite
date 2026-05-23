import express from 'express';
const router = express.Router();
import { Food } from '../models/food.js';
import { user as User } from '../models/user.js';
import { Order } from '../models/order.js';
import { jwtAuthMiddleware, generateToken } from '../jwt.js';

// Middleware to check if the user is an admin
const checkAdminRole = async (req, res, next) => {
    try {
        if (!req.user || req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Requires admin privileges' });
        }
        next();
    } catch (err) {
        res.status(500).json({ error: 'Internal server error' });
    }
};

// ==========================================
// BROWSING FOOD
// ==========================================

// GET /food/search - Search for specific food
router.get('/food/search', async (req, res) => {
    try {
        const { q } = req.query;
        if (!q) {
            return res.status(400).json({ error: 'Search query is required' });
        }
        // Text search using existing indexes in the Food model
        const foods = await Food.find({ $text: { $search: q } });
        res.status(200).json(foods);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /food - Get list of all food
router.get('/food', async (req, res) => {
    try {
        const foods = await Food.find({});
        res.status(200).json(foods);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /food/:id - View food details
router.get('/food/:id', async (req, res) => {
    try {
        const food = await Food.findById(req.params.id);
        if (!food) return res.status(404).json({ error: 'Food not found' });
        res.status(200).json(food);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ==========================================
// CART
// ==========================================

// POST /cart/:foodId - Add specific food to cart
router.post('/cart/:foodId', jwtAuthMiddleware, async (req, res) => {
    try {
        const foodId = req.params.foodId;
        const userId = req.user.id;

        const food = await Food.findById(foodId);
        if (!food) return res.status(404).json({ error: 'Food not found' });

        const userData = await User.findById(userId);
        
        // check if food already in cart
        const cartItemIndex = userData.cart.findIndex(item => item.foodId.toString() === foodId);
        if (cartItemIndex > -1) {
            userData.cart[cartItemIndex].quantity += 1;
        } else {
            userData.cart.push({ foodId, quantity: 1 });
        }

        await userData.save();
        res.status(200).json({ message: 'Food added to cart', cart: userData.cart });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /cart - View the user's cart
router.get('/cart', jwtAuthMiddleware, async (req, res) => {
    try {
        const userId = req.user.id; // securely fetch from jwt
        const userData = await User.findById(userId).populate('cart.foodId');
        res.status(200).json({ cart: userData.cart });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /cart/:foodId - Remove food from cart
router.delete('/cart/:foodId', jwtAuthMiddleware, async (req, res) => {
    try {
        const foodId = req.params.foodId;
        const userId = req.user.id;

        const userData = await User.findById(userId);
        userData.cart = userData.cart.filter(item => item.foodId.toString() !== foodId);
        await userData.save();

        res.status(200).json({ message: 'Food removed from cart', cart: userData.cart });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ==========================================
// CHECKOUT & ORDERS
// ==========================================

// POST /checkout - Enable users to place an order for the items in cart
router.post('/checkout', jwtAuthMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const userData = await User.findById(userId).populate('cart.foodId');

        if (!userData.cart || userData.cart.length === 0) {
            return res.status(400).json({ error: 'Cart is empty' });
        }

        let totalAmount = 0;
        const orderItems = [];

        for (const item of userData.cart) {
            if (item.foodId) {
                totalAmount += item.foodId.price * item.quantity;
                orderItems.push({
                    food: item.foodId._id,
                    quantity: item.quantity,
                    price: item.foodId.price
                });
            }
        }

        const newOrder = new Order({
            user: userId,
            items: orderItems,
            totalAmount
        });

        const savedOrder = await newOrder.save();

        // Clear user cart and store order
        userData.cart = [];
        userData.orders.push(savedOrder._id);
        await userData.save();

        res.status(201).json({ message: 'Order placed successfully', order: savedOrder });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /orders - Allow users to view their order history
router.get('/orders', jwtAuthMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const orders = await Order.find({ user: userId }).populate('items.food');
        res.status(200).json(orders);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ==========================================
// WISHLIST
// ==========================================

// POST /wishlist/:foodId - Add a food to wishlist
router.post('/wishlist/:foodId', jwtAuthMiddleware, async (req, res) => {
    try {
        const foodId = req.params.foodId;
        const userId = req.user.id;

        const food = await Food.findById(foodId);
        if (!food) return res.status(404).json({ error: 'Food not found' });

        const userData = await User.findById(userId);
        if (!userData.wishlist.includes(foodId)) {
            userData.wishlist.push(foodId);
            await userData.save();
        }

        res.status(200).json({ message: 'Food added to wishlist', wishlist: userData.wishlist });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /wishlist - View the user's wishlist
router.get('/wishlist', jwtAuthMiddleware, async (req, res) => {
    try {
        const userId = req.user.id;
        const userData = await User.findById(userId).populate('wishlist');
        res.status(200).json({ wishlist: userData.wishlist });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /wishlist/:foodId - Remove a food from the wishlist
router.delete('/wishlist/:foodId', jwtAuthMiddleware, async (req, res) => {
    try {
        const foodId = req.params.foodId;
        const userId = req.user.id;

        const userData = await User.findById(userId);
        userData.wishlist = userData.wishlist.filter(id => id.toString() !== foodId);
        await userData.save();

        res.status(200).json({ message: 'Food removed from wishlist', wishlist: userData.wishlist });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// ==========================================
// ADMIN
// ==========================================

// POST /admin/signup - Admin signup
router.post('/admin/signup', async (req, res) => {
    try {
        const { name, age, email, mobile, address, password } = req.body;
        
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ error: 'User with this email already exists' });
        }

        const newAdmin = new User({
            name, 
            age, 
            email, 
            mobile, 
            address, 
            password,
            role: 'admin' // Forced admin role
        }); 

        const response = await newAdmin.save();
        const payload = { id: response.id, role: response.role };
        
        const token = generateToken(payload);
        res.status(201).json({ response, token });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// POST /admin/login - Admin login
router.post('/admin/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        const userData = await User.findOne({ email });

        if (!userData || !(await userData.comparePassword(password))) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }

        if (userData.role !== 'admin') {
            return res.status(403).json({ error: 'Not an admin account' });
        }

        const payload = { id: userData.id, role: userData.role };
        const token = generateToken(payload);
        
        res.status(200).json({ message: 'Admin login successful', token });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});


// POST /admin/food - Create new food product
router.post('/admin/food', jwtAuthMiddleware, checkAdminRole, async (req, res) => {
    try {
        const newFood = new Food(req.body);
        const savedFood = await newFood.save();
        res.status(201).json({ message: 'Food created successfully', food: savedFood });
    } catch (err) {
        console.error(err);
        res.status(400).json({ error: err.message || 'Error occurred while saving food' });
    }
});

// PUT /admin/food/:foodId - Update an existing food
router.put('/admin/food/:foodId', jwtAuthMiddleware, checkAdminRole, async (req, res) => {
    try {
        const foodId = req.params.foodId;
        const updatedFood = await Food.findByIdAndUpdate(foodId, req.body, { new: true, runValidators: true });
        
        if (!updatedFood) {
            return res.status(404).json({ error: 'Food not found' });
        }
        res.status(200).json({ message: 'Food updated successfully', food: updatedFood });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// DELETE /admin/food/:foodId - Delete a food
router.delete('/admin/food/:foodId', jwtAuthMiddleware, checkAdminRole, async (req, res) => {
    try {
        const foodId = req.params.foodId;
        const deletedFood = await Food.findByIdAndDelete(foodId);
        
        if (!deletedFood) {
            return res.status(404).json({ error: 'Food not found' });
        }
        res.status(200).json({ message: 'Food deleted successfully' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// GET /admin/orders - View customer orders
router.get('/admin/orders', jwtAuthMiddleware, checkAdminRole, async (req, res) => {
    try {
        const orders = await Order.find()
            .populate('user', 'name email mobile')
            .populate('items.food');
        res.status(200).json(orders);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// PUT /admin/orders/:orderId - Manage customer orders
router.put('/admin/orders/:orderId', jwtAuthMiddleware, checkAdminRole, async (req, res) => {
    try {
        const orderId = req.params.orderId;
        const { status } = req.body; 

        if (!status) {
            return res.status(400).json({ error: 'Status is required' });
        }

        const updatedOrder = await Order.findByIdAndUpdate(
            orderId, 
            { status }, 
            { new: true, runValidators: true }
        );

        if (!updatedOrder) {
            return res.status(404).json({ error: 'Order not found' });
        }

        res.status(200).json({ message: 'Order updated successfully', order: updatedOrder });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

export default router;