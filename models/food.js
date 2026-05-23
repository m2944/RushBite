import mongoose from 'mongoose'; 

const foodSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'A food item must have a title'],
        trim: true
    },
    restaurant: {
        type: String,
        required: [true, 'A food item must have a restaurant'],
        trim: true
    },
    description: {
        type: String,
        required: [true, 'Please provide a food description']
    },
    price: {
        type: Number,
        required: [true, 'A food item must have a price'],
        min: [0, 'Price cannot be negative']
    },
    category: {
        type: String,
        required: [true, 'Please specify a category (e.g., burger, pizza)'],
        lowercase: true,
        index: true
    },
    isAvailable: {
        type: Boolean,
        default: true
    },
    imageUrl: {
        type: String,
        default: 'https://via.placeholder.com/150' 
    }
}, { timestamps: true });

// Indexing for "Search food" functionality
// This makes searching by title, restaurant, and category much faster
foodSchema.index({ title: 'text', restaurant: 'text', category: 'text' });

export const Food = mongoose.model('Food', foodSchema);
