const express = require('express');
const axios = require('axios');
const { auth } = require('../middleware/auth');
const router = express.Router();

// Common medicine-food interactions database (built-in, no API key needed)
const INTERACTIONS_DB = {
    amoxicillin: {
        milk: { risk: 'Moderate', explanation: 'Milk may reduce the absorption of certain antibiotics including amoxicillin. It is recommended to take the medicine 1–2 hours before or after consuming dairy products.' },
        alcohol: { risk: 'High', explanation: 'Alcohol can interfere with amoxicillin effectiveness and increase side effects such as nausea, vomiting, and stomach upset.' },
        grapefruit: { risk: 'Low', explanation: 'Grapefruit has minimal interaction with amoxicillin. Generally safe to consume together.' },
        yogurt: { risk: 'Moderate', explanation: 'Yogurt and other dairy products may reduce antibiotic absorption. Space them 2 hours apart.' }
    },
    metformin: {
        alcohol: { risk: 'High', explanation: 'Alcohol significantly increases the risk of lactic acidosis when taken with metformin. Avoid alcohol consumption.' },
        sugar: { risk: 'Moderate', explanation: 'High sugar foods counteract the blood-sugar lowering effect of metformin. Maintain a balanced diet.' },
        fiber: { risk: 'Low', explanation: 'High-fiber foods are generally beneficial with metformin but may slow its absorption slightly.' },
        grapefruit: { risk: 'Low', explanation: 'No significant interaction between metformin and grapefruit.' }
    },
    warfarin: {
        'vitamin k': { risk: 'High', explanation: 'Vitamin K rich foods (spinach, kale, broccoli) can reduce warfarin effectiveness. Maintain consistent vitamin K intake.' },
        spinach: { risk: 'High', explanation: 'Spinach is very high in Vitamin K which directly counteracts warfarin. Keep intake consistent and inform your doctor.' },
        alcohol: { risk: 'High', explanation: 'Alcohol can enhance the blood-thinning effect of warfarin, increasing bleeding risk.' },
        cranberry: { risk: 'High', explanation: 'Cranberry juice may increase warfarin levels in blood, raising bleeding risk. Avoid large quantities.' },
        grapefruit: { risk: 'Moderate', explanation: 'Grapefruit can increase warfarin levels. Limit consumption and monitor INR levels.' },
        garlic: { risk: 'Moderate', explanation: 'Garlic supplements may increase bleeding risk with warfarin. Inform your doctor if taking garlic supplements.' },
        green_tea: { risk: 'Moderate', explanation: 'Green tea contains vitamin K and may reduce warfarin effectiveness. Limit to 1-2 cups daily.' }
    },
    aspirin: {
        alcohol: { risk: 'High', explanation: 'Alcohol with aspirin greatly increases risk of stomach bleeding and ulcers. Avoid alcohol.' },
        ibuprofen: { risk: 'High', explanation: 'Taking ibuprofen with aspirin can reduce aspirin\'s heart-protective effects and increase GI bleeding risk.' },
        coffee: { risk: 'Moderate', explanation: 'Caffeine may enhance aspirin absorption but can increase stomach irritation. Take with food.' },
        fish_oil: { risk: 'Moderate', explanation: 'Fish oil has blood-thinning properties that may add to aspirin\'s effects. Monitor for unusual bleeding.' }
    },
    lisinopril: {
        potassium: { risk: 'High', explanation: 'Lisinopril can increase potassium levels. Avoid potassium-rich supplements and excess bananas, oranges, potatoes.' },
        banana: { risk: 'Moderate', explanation: 'Bananas are high in potassium. Lisinopril already increases potassium levels, so moderate banana intake.' },
        salt: { risk: 'Moderate', explanation: 'Salt substitutes often contain potassium. Avoid salt substitutes while on lisinopril.' },
        alcohol: { risk: 'Moderate', explanation: 'Alcohol may enhance the blood pressure lowering effect of lisinopril, causing dizziness.' }
    },
    atorvastatin: {
        grapefruit: { risk: 'High', explanation: 'Grapefruit significantly increases atorvastatin levels in blood, raising risk of muscle damage (rhabdomyolysis). Avoid grapefruit.' },
        alcohol: { risk: 'High', explanation: 'Both atorvastatin and alcohol are processed by the liver. Combined use increases liver damage risk.' },
        oatmeal: { risk: 'Low', explanation: 'Oatmeal is beneficial with statins as it also helps lower cholesterol. No negative interaction.' },
        'red yeast rice': { risk: 'High', explanation: 'Red yeast rice contains natural statins. Combining with atorvastatin can cause statin overdose effects.' }
    },
    paracetamol: {
        alcohol: { risk: 'High', explanation: 'Alcohol with paracetamol significantly increases risk of liver damage. Avoid alcohol while taking paracetamol.' },
        coffee: { risk: 'Low', explanation: 'Caffeine may slightly enhance paracetamol\'s pain-relieving effects. Generally safe in moderate amounts.' },
        milk: { risk: 'Low', explanation: 'No significant interaction between paracetamol and milk. Safe to consume together.' }
    },
    ibuprofen: {
        alcohol: { risk: 'High', explanation: 'Alcohol with ibuprofen greatly increases risk of stomach bleeding and kidney problems.' },
        coffee: { risk: 'Moderate', explanation: 'Caffeine can increase stomach irritation caused by ibuprofen. Take with food to minimize effects.' },
        'blood thinners': { risk: 'High', explanation: 'Ibuprofen with blood thinners significantly increases bleeding risk. Consult your doctor.' }
    },
    ciprofloxacin: {
        milk: { risk: 'High', explanation: 'Dairy products significantly reduce ciprofloxacin absorption. Take 2 hours before or 6 hours after dairy.' },
        calcium: { risk: 'High', explanation: 'Calcium supplements reduce ciprofloxacin absorption. Space them at least 2 hours apart.' },
        coffee: { risk: 'Moderate', explanation: 'Ciprofloxacin can increase caffeine effects, causing jitteriness and insomnia. Limit coffee intake.' },
        iron: { risk: 'High', explanation: 'Iron supplements reduce ciprofloxacin absorption. Take at least 2 hours apart.' }
    },
    omeprazole: {
        alcohol: { risk: 'Moderate', explanation: 'Alcohol can worsen acid reflux, counteracting omeprazole benefits. Limit alcohol consumption.' },
        coffee: { risk: 'Moderate', explanation: 'Coffee stimulates acid production, which may reduce omeprazole effectiveness. Limit intake.' },
        calcium: { risk: 'Moderate', explanation: 'Long-term omeprazole use may reduce calcium absorption. Consider calcium supplements if on long-term therapy.' }
    }
};

// Helper: Find interaction
function findInteraction(medicine, food) {
    const medLower = medicine.toLowerCase().trim();
    const foodLower = food.toLowerCase().trim();

    for (const [med, interactions] of Object.entries(INTERACTIONS_DB)) {
        if (medLower.includes(med) || med.includes(medLower)) {
            for (const [fd, info] of Object.entries(interactions)) {
                if (foodLower.includes(fd) || fd.includes(foodLower)) {
                    return { medicine: med, food: fd, ...info };
                }
            }
            // No specific food interaction found
            return {
                medicine: med, food: foodLower,
                risk: 'Low',
                explanation: `No known significant interaction found between ${med} and ${foodLower}. However, always consult your doctor or pharmacist for personalized advice.`
            };
        }
    }
    return null;
}

// Helper: Extract medicine and food from query
function extractMedicineAndFood(query) {
    const medicines = Object.keys(INTERACTIONS_DB);
    let foundMedicine = null;
    let foundFood = null;

    const queryLower = query.toLowerCase();

    for (const med of medicines) {
        if (queryLower.includes(med)) {
            foundMedicine = med;
            break;
        }
    }

    const foods = ['milk', 'alcohol', 'grapefruit', 'coffee', 'tea', 'green tea', 'yogurt',
        'banana', 'spinach', 'garlic', 'cranberry', 'sugar', 'fiber', 'iron', 'calcium',
        'potassium', 'vitamin k', 'oatmeal', 'red yeast rice', 'fish oil', 'ibuprofen',
        'blood thinners', 'salt', 'juice', 'water', 'food', 'egg', 'rice', 'bread',
        'chocolate', 'cheese', 'orange', 'lemon', 'honey', 'turmeric', 'ginger'];

    for (const food of foods) {
        if (queryLower.includes(food)) {
            foundFood = food;
            break;
        }
    }

    return { medicine: foundMedicine, food: foundFood };
}

// Try OpenFDA API (free, no key)
async function queryOpenFDA(medicine) {
    try {
        const response = await axios.get(
            `https://api.fda.gov/drug/label.json?search=openfda.generic_name:"${medicine}"&limit=1`,
            { timeout: 5000 }
        );
        if (response.data.results && response.data.results.length > 0) {
            const result = response.data.results[0];
            return {
                drugInteractions: result.drug_interactions ? result.drug_interactions[0] : null,
                warnings: result.warnings ? result.warnings[0] : null,
                foodInteraction: result.food_interaction ? result.food_interaction[0] : null
            };
        }
        return null;
    } catch (err) {
        return null;
    }
}

// Chat endpoint
router.post('/', auth, async (req, res) => {
    try {
        const { query } = req.body;
        if (!query) return res.status(400).json({ error: 'Query is required.' });

        const { medicine, food } = extractMedicineAndFood(query);

        let response = {
            query,
            medicine: medicine || 'Not identified',
            food: food || 'Not identified',
            risk: 'Unknown',
            explanation: '',
            source: 'Built-in Database',
            fdaData: null
        };

        // Check built-in database first
        if (medicine && food) {
            const interaction = findInteraction(medicine, food);
            if (interaction) {
                response.risk = interaction.risk;
                response.explanation = interaction.explanation;
            }
        } else if (medicine && !food) {
            response.explanation = `Medicine "${medicine}" identified. Please also mention the food item you want to check interaction with. Example: "Can I take ${medicine} with milk?"`;
            response.risk = 'Info';
        } else if (!medicine && food) {
            response.explanation = `Food "${food}" identified but could not identify the medicine. Please mention the medicine name. Example: "Can I take amoxicillin with ${food}?"`;
            response.risk = 'Info';
        } else {
            response.explanation = 'Could not identify medicine or food from your query. Try asking something like: "Can I drink milk after taking amoxicillin?" or "Is it safe to have alcohol with paracetamol?"';
            response.risk = 'Info';
        }

        // Try to get additional data from OpenFDA
        if (medicine) {
            const fdaData = await queryOpenFDA(medicine);
            if (fdaData) {
                response.fdaData = fdaData;
                response.source = 'Built-in Database + OpenFDA';
            }
        }

        res.json(response);
    } catch (err) {
        res.status(500).json({ error: 'Server error: ' + err.message });
    }
});

module.exports = router;
