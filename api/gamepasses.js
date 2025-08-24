// api/gamepasses.js
const axios = require('axios');

module.exports = async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }
    
    // Get userId from query
    const { userId } = req.query;
    
    if (!userId) {
        return res.json({ 
            success: false, 
            error: 'No userId provided' 
        });
    }
    
    console.log('Fetching gamepasses for user:', userId);
    
    try {
        const gamepasses = [];
        
        // Fetch user's games
        const gamesUrl = `https://games.roblox.com/v2/users/${userId}/games?limit=50&sortOrder=Asc`;
        const gamesResponse = await axios.get(gamesUrl);
        
        if (gamesResponse.data && gamesResponse.data.data) {
            // For each game, get gamepasses
            for (const game of gamesResponse.data.data) {
                try {
                    const passesUrl = `https://games.roblox.com/v1/games/${game.rootPlaceId}/game-passes?limit=100&sortOrder=Asc`;
                    const passesResponse = await axios.get(passesUrl);
                    
                    if (passesResponse.data && passesResponse.data.data) {
                        for (const pass of passesResponse.data.data) {
                            // Add gamepass to list
                            gamepasses.push({
                                id: pass.id,
                                name: pass.name || `Donate ${pass.price || 0} R$`,
                                price: pass.price || 0,
                                description: pass.description || 'Support the creator!',
                                sellerId: pass.sellerId || userId,
                                sellerName: pass.sellerName || 'Player',
                                sellerType: pass.sellerType,
                                iconImageId: pass.iconImageId,
                                isForSale: pass.isForSale,
                                productId: pass.productId,
                                gameId: game.id,
                                gameName: game.name
                            });
                        }
                    }
                } catch (err) {
                    console.error(`Error fetching passes for game ${game.name}:`, err.message);
                }
            }
        }
        
        // If no gamepasses found, return defaults
        if (gamepasses.length === 0) {
            const defaultAmounts = [5, 10, 25, 50, 100, 500];
            for (const amount of defaultAmounts) {
                gamepasses.push({
                    id: 0,
                    name: `Donate ${amount} R$`,
                    price: amount,
                    description: `Support with ${amount} Robux`,
                    sellerId: userId,
                    isDefault: true
                });
            }
        }
        
        // Sort by price
        gamepasses.sort((a, b) => a.price - b.price);
        
        return res.json({ 
            success: true, 
            gamepasses: gamepasses,
            totalFound: gamepasses.length
        });
        
    } catch (error) {
        console.error('Error:', error.message);
        
        // Return default gamepasses on error
        const defaultAmounts = [5, 10, 25, 50, 100];
        const defaultGamepasses = defaultAmounts.map(amount => ({
            id: 0,
            name: `Donate ${amount} R$`,
            price: amount,
            description: `Support with ${amount} Robux`,
            sellerId: userId,
            isDefault: true
        }));
        
        return res.json({ 
            success: true, 
            gamepasses: defaultGamepasses,
            note: 'Using default values due to error',
            error: error.message
        });
    }
};