import mongoose from 'mongoose';
import bcrypt from 'bcrypt';


const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    age: {
        type: Number,
        required: true,
        min: [12, 'Must be at least 12 years old'],
        max: [99, 'Age must be realistic']
    },
    email: {
        type: String,
        required: true,
        unique: true, // Crucial for login
        trim: true,
        lowercase: true
    },
    mobile: {
        type: String,
        required: true,
    },
    address: {
        street: String,
        city: String,
        state: String,
        zipcode: String,
        country: String
    },
    password: {
        type: String,
        required: true,
        minlength: 8,
        maxlenght: 20,
        select: false
    },
    role: {
        type: String,
        enum: ['buyer', 'admin'],
        default: 'buyer',
    },

    wishlist: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Food' // References your Food model
    }],

    // For: "Add to Cart" and "View Cart"
    cart: [{
        foodId: { type: mongoose.Schema.Types.ObjectId, ref: 'Food' },
        quantity: { type: Number, default: 1 }
    }],

    // For: "View Orders"
    orders: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order' // References your Order model
    }]


}, { timestamps: true }); // Automatically adds createdAt and updatedAt





userSchema.pre('save', async function (next) {
    const person = this;

    //Hash the password only if it has been modified (or is new)
    if (!this.isModified('password')) {
        return;
    }
    if (!person.password) {
        return;
    }

    try {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(person.password, salt);
        person.password = hashedPassword;
    } catch (err) {
        throw err;
    }
})

userSchema.methods.comparePassword = async function (candidatePassword) {
    try {
        const isMatch = await bcrypt.compare(candidatePassword, this.password);
        return isMatch;
    } catch (err) {

    }
}

export const user = mongoose.model('user', userSchema);