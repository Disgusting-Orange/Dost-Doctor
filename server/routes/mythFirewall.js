const express = require('express');
const { auth } = require('../middleware/auth');
const mythDatabase = require('../data/mythDatabase.json');
const router = express.Router();

// Text similarity using word overlap (Jaccard similarity)
function calculateSimilarity(text1, text2) {
    const words1 = new Set(text1.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 2));
    const words2 = new Set(text2.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 2));

    const intersection = new Set([...words1].filter(w => words2.has(w)));
    const union = new Set([...words1, ...words2]);

    if (union.size === 0) return 0;
    return intersection.size / union.size;
}

// Find best matching myth
function findBestMatch(claim) {
    let bestMatch = null;
    let bestScore = 0;

    for (const myth of mythDatabase) {
        const score = calculateSimilarity(claim, myth.claim);
        if (score > bestScore) {
            bestScore = score;
            bestMatch = myth;
        }
    }

    // Also check keyword-based matching
    const claimLower = claim.toLowerCase();
    for (const myth of mythDatabase) {
        const mythWords = myth.claim.toLowerCase().split(/\s+/).filter(w => w.length > 3);
        const matchingWords = mythWords.filter(w => claimLower.includes(w));
        const keywordScore = matchingWords.length / Math.max(mythWords.length, 1);

        if (keywordScore > bestScore) {
            bestScore = keywordScore;
            bestMatch = myth;
        }
    }

    return { match: bestMatch, score: bestScore };
}

// Myth check endpoint
router.post('/', auth, async (req, res) => {
    try {
        const { claim } = req.body;
        if (!claim) return res.status(400).json({ error: 'Health claim is required.' });

        const { match, score } = findBestMatch(claim);

        if (match && score > 0.15) {
            res.json({
                claim,
                classification: match.classification,
                explanation: match.explanation,
                category: match.category,
                confidence: Math.min(Math.round(score * 100), 98) + '%',
                matchedClaim: match.claim,
                source: 'DOST-DOCTOR Medical Knowledge Base',
                disclaimer: 'This information is for educational purposes only. Always consult a qualified healthcare professional for medical advice.'
            });
        } else {
            res.json({
                claim,
                classification: 'Unverified',
                explanation: 'This health claim could not be matched to our knowledge base. We recommend consulting a qualified healthcare professional or checking trusted medical sources like WHO, Mayo Clinic, or PubMed for verification.',
                category: 'unknown',
                confidence: 'N/A',
                matchedClaim: null,
                source: 'DOST-DOCTOR Medical Knowledge Base',
                disclaimer: 'This information is for educational purposes only. Always consult a qualified healthcare professional for medical advice.'
            });
        }
    } catch (err) {
        res.status(500).json({ error: 'Server error: ' + err.message });
    }
});

// Get all myth categories
router.get('/categories', async (req, res) => {
    const categories = [...new Set(mythDatabase.map(m => m.category))];
    res.json({ categories });
});

module.exports = router;
