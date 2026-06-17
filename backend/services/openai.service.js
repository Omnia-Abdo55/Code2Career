const OpenAI = require('openai');

// Initialize OpenAI client
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY
});

const FALLBACK_QUESTIONS = [
    {
        question: "What aspect of technology interests you the most?",
        options: [
            "Building visible user interfaces and applications",
            "Automating systems and server infrastructure",
            "Protecting data and systems from attacks",
            "Analyzing data and training smart models"
        ]
    },
    {
        question: "How do you prefer to solve problems?",
        options: [
            "By writing code to create new features",
            "By optimizing workflows and pipelines",
            "By finding vulnerabilities and securing them",
            "By finding patterns in large datasets"
        ]
    },
    {
        question: "Which subject do you find most appealing?",
        options: [
            "Software Architecture & Design Patterns",
            "Cloud Computing & Virtualization",
            "Network Security & Cryptography",
            "Statistics & Linear Algebra"
        ]
    },
    {
        question: "What is your preferred work style?",
        options: [
            "Creating tangible products users interact with",
            "Ensuring system reliability and uptime",
            "Investigating security incidents and risks",
            "Experimenting with algorithms and models"
        ]
    },
    {
        question: "Which tool sounds most interesting to learn?",
        options: [
            "React / Node.js (Web Frameworks)",
            "Docker / Kubernetes (Containerization)",
            "Wireshark / Metasploit (Security Tools)",
            "TensorFlow / PyTorch (AI Libraries)"
        ]
    },
    {
        question: "What kind of projects would you like to work on?",
        options: [
            "E-commerce websites or mobile apps",
            "Cloud infrastructure and deployment scripts",
            "Secure banking systems or firewalls",
            "Recommendation engines or chatbots"
        ]
    },
    {
        question: "How do you handle repetitive tasks?",
        options: [
            "I write a function to do it for me",
            "I build an automated pipeline to handle it",
            "I check if it introduces a security risk",
            "I train a model to learn how to do it"
        ]
    },
    {
        question: "What defines success for you in a project?",
        options: [
            "A polished, bug-free user experience",
            "A system that never goes down (99.9% uptime)",
            "A system that cannot be hacked",
            "A model that predicts outcomes accurately"
        ]
    },
    {
        question: "Which headline grabs your attention?",
        options: [
            "\"New Framework Revolutionizes Web Development\"",
            "\"How to Scale to 1 Million Users with Kubernetes\"",
            "\"Major Data Breach Exposes Millions of Passwords\"",
            "\"AI Model Passes Bar Exam with Flying Colors\""
        ]
    },
    {
        question: "If you could pick a superpower, what would it be?",
        options: [
            "The ability to build anything instantly",
            "The ability to be everywhere at once",
            "The ability to be invisible and untouchable",
            "The ability to predict the future"
        ]
    }
];

/**
 * Generate personalized quiz questions based on user's "about you" text
 * @param {string} aboutYouText - Student's self-description
 * @returns {Promise<Array>} Array of 10 questions with 4 options each
 */
async function generateQuizQuestions(aboutYouText) {
    // If no API Key configured, return fallback immediately
    if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY.includes('your-openai-api-key')) {
        console.log('⚠️  OpenAI API key missing or invalid. Using fallback questions.');
        return FALLBACK_QUESTIONS;
    }

    const prompt = `Based on the following student description, generate exactly 10 career interest questions to help determine if they should pursue one of these tracks:

Available Tracks:
1. Software Engineering
2. DevOps
3. Cybersecurity
4. AI/ML
5. Data Science & Analytics
6. Cloud Infrastructure
7. Mobile App Development
8. Product Management
9. Quality Assurance
10. Data Engineering

Student description: "${aboutYouText}"

Generate 10 thoughtful questions with 4 answer options each. The questions should help identify:
1. Problem-solving preferences
2. Technical interests
3. Work style preferences
4. Learning preferences
5. Career goals

Return ONLY a valid JSON array with this EXACT structure (no markdown, no code blocks):
[
  {
    "question": "Question text here?",
    "options": ["Option 1", "Option 2", "Option 3", "Option 4"]
  }
]

Make the questions specific and relevant to the student's interests mentioned in their description. Each question must have exactly 4 options.`;

    try {
        const completion = await openai.chat.completions.create({
            model: "gpt-4o",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.7,
            max_tokens: 2000
        });

        const content = completion.choices[0].message.content.trim();

        // Remove markdown code blocks if present
        const jsonContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

        const questions = JSON.parse(jsonContent);

        // Validate structure
        if (!Array.isArray(questions) || questions.length !== 10) {
            console.warn('⚠️  AI generated incorrect number of questions. Using fallback.');
            return FALLBACK_QUESTIONS;
        }

        return questions;
    } catch (error) {
        console.error('Error generating quiz questions:', error.message);
        console.log('⚠️  Using fallback questions due to AI error.');
        return FALLBACK_QUESTIONS;
    }
}

/**
 * Recommend track based on quiz answers and user description
 * @param {Array} questions - Quiz questions
 * @param {Array} answers - User's answer indices (0-3)
 * @param {string} aboutYouText - Student's self-description
 * @returns {Promise<Object>} Recommended track with scores
 */
async function recommendTrack(questions, answers, aboutYouText) {
    // Build Q&A text
    const qaText = questions.map((q, i) =>
        `Q${i + 1}: ${q.question}\nA: ${q.options[answers[i]]}`
    ).join('\n\n');

    const prompt = `Based on this student's description and quiz responses, recommend ONE track from the available tracks.

Available Tracks:
- Software Engineering
- DevOps
- Cybersecurity
- AI/ML
- Data Science & Analytics
- Cloud Infrastructure
- Mobile App Development
- Product Management
- Quality Assurance
- Data Engineering

Student description: "${aboutYouText}"

Quiz responses:
${qaText}

Analyze the responses and provide scores (0-100) for each track. Return ONLY valid JSON (no markdown, no code blocks):
{
  "recommendedTrack": "Software Engineering",
  "scores": {
    "softwareEngineering": 85,
    "devops": 60,
    "cybersecurity": 45,
    "aiml": 70,
    "dataScienceAnalytics": 55,
    "cloudInfrastructure": 50,
    "mobileAppDevelopment": 65,
    "productManagement": 40,
    "qualityAssurance": 35,
    "dataEngineering": 45
  },
  "reasoning": "Brief explanation (2-3 sentences) why this track is recommended"
}

The recommendedTrack must be EXACTLY one of the available track names listed above. Use the exact name as it appears in the list.`;

    try {
        const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.3,
            max_tokens: 400
        });

        const content = completion.choices[0].message.content.trim();

        // Remove markdown code blocks if present
        const jsonContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

        const result = JSON.parse(jsonContent);

        // Validate structure
        const validTracks = [
            'Software Engineering', 'DevOps', 'Cybersecurity', 'AI/ML',
            'Data Science & Analytics', 'Cloud Infrastructure', 'Mobile App Development',
            'Product Management', 'Quality Assurance', 'Data Engineering'
        ];
        if (!validTracks.includes(result.recommendedTrack)) {
            throw new Error('Invalid track recommendation');
        }

        if (!result.scores || typeof result.scores !== 'object') {
            throw new Error('Invalid scores structure');
        }

        return result;
    } catch (error) {
        console.error('Error recommending track:', error);
        throw new Error('Failed to recommend track: ' + error.message);
    }
}

/**
 * Generate lecture content dynamically
 * @param {string} lectureTitle - Title of the lecture
 * @param {string} courseTitle - Title of the course
 * @param {string} trackName - Name of the track
 * @param {Array} topics - Topics to cover
 * @returns {Promise<string>} Generated lecture content in markdown
 */
async function generateLectureContent(lectureTitle, courseTitle, trackName, topics = []) {
    const topicsText = topics.length > 0 ? topics.join(', ') : 'general introduction';

    const prompt = `Create comprehensive lecture content for:
Track: ${trackName}
Course: ${courseTitle}
Lecture: ${lectureTitle}
Topics to cover: ${topicsText}

Generate detailed lecture content in Markdown format including:
1. Introduction (brief overview)
2. Key concepts with clear explanations
3. Practical examples
4. Code examples (if applicable)
5. Summary of key takeaways
6. Additional resources or next steps

Make it educational, engaging, and suitable for students learning this topic for the first time. Use proper markdown formatting with headers, bullet points, and code blocks where appropriate.`;

    try {
        const completion = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.7,
            max_tokens: 2000
        });

        return completion.choices[0].message.content;
    } catch (error) {
        console.error('Error generating lecture content:', error);
        throw new Error('Failed to generate lecture content: ' + error.message);
    }
}





/**
 * Standardized behavioral/introductory questions (always 10)
 * These are asked in every interview regardless of track
 */
const BEHAVIORAL_QUESTIONS = [
    {
        id: 'bh1',
        question: 'Where do you see yourself in 3-5 years, and what steps are you taking to get there?',
        category: 'career-vision',
        followUp: 'That shows good forward thinking. Let me ask about your background...'
    },
    {
        id: 'bh2',
        question: 'Why did you choose this field, and what excites you most about it?',
        category: 'motivation',
        followUp: 'Passion is important. Tell me more about your journey...'
    },
    {
        id: 'bh3',
        question: 'Tell me about a project you\'re most proud of and what you learned from it.',
        category: 'project-pride',
        followUp: 'That project sounds interesting. I\'d like to hear about challenges...'
    },
    {
        id: 'bh4',
        question: 'How do you handle feedback or criticism about your work? Can you give an example?',
        category: 'feedback-handling',
        followUp: 'Being open to feedback is crucial. Let\'s discuss teamwork...'
    },
    {
        id: 'bh5',
        question: 'Describe a time when you had to learn something new quickly to complete a task or project.',
        category: 'learning-ability',
        followUp: 'Continuous learning is key in tech. Tell me about collaboration...'
    },
    {
        id: 'bh6',
        question: 'How do you approach working with a team that has different skill levels or opinions?',
        category: 'teamwork',
        followUp: 'Team dynamics are important. Let\'s talk about problem-solving...'
    },
    {
        id: 'bh7',
        question: 'Describe a challenging problem you faced and how you went about solving it.',
        category: 'problem-solving',
        followUp: 'Good problem-solving skills. Let me ask about your technical approach...'
    },
    {
        id: 'bh8',
        question: 'What would you do if you had to meet a tight deadline with limited resources?',
        category: 'time-pressure',
        followUp: 'Time management is essential. Let\'s discuss your work style...'
    },
    {
        id: 'bh9',
        question: 'How do you stay updated with the latest trends and technologies in your field?',
        category: 'self-improvement',
        followUp: 'Always learning is important. One more question...'
    },
    {
        id: 'bh10',
        question: 'What do you believe are the most important qualities for success in this industry, and how do you embody them?',
        category: 'self-awareness',
        followUp: 'Excellent insight! Thank you for sharing your perspective.'
    }
];

/**
 * Generate interview questions (technical + behavioral)
 * @param {string} track - User's recommended track
 * @param {Array} skills - Skills from CV
 * @param {string} userName - User's name
 * @returns {Promise<Object>} Technical and behavioral questions
 */
async function generateInterviewQuestions(track, skills = [], userName = '') {
    const skillsText = skills.length > 0 ? skills.join(', ') : 'general programming';

    const prompt = `You are an expert technical interviewer for the "${track}" track.

Generate exactly 5 track-specific TECHNICAL questions based on the candidate's skills: ${skillsText}

Then, ALWAYS include these 10 standardized BEHAVIORAL questions (copy them exactly as provided):

BEHAVIORAL QUESTIONS (always include these):
1. "Where do you see yourself in 3-5 years, and what steps are you taking to get there?" (career-vision)
2. "Why did you choose this field, and what excites you most about it?" (motivation)
3. "Tell me about a project you're most proud of and what you learned from it." (project-pride)
4. "How do you handle feedback or criticism about your work? Can you give an example?" (feedback-handling)
5. "Describe a time when you had to learn something new quickly to complete a task or project." (learning-ability)
6. "How do you approach working with a team that has different skill levels or opinions?" (teamwork)
7. "Describe a challenging problem you faced and how you went about solving it." (problem-solving)
8. "What would you do if you had to meet a tight deadline with limited resources?" (time-pressure)
9. "How do you stay updated with the latest trends and technologies in your field?" (self-improvement)
10. "What do you believe are the most important qualities for success in this industry, and how do you embody them?" (self-awareness)

Return ONLY valid JSON with this exact structure:
{
    "technicalQuestions": [
        {
            "id": "tech1",
            "question": "Technical question text here?",
            "category": "technical",
            "followUp": "Great follow-up message"
        }
    ],
    "behavioralQuestions": [
        {
            "id": "bh1",
            "question": "Where do you see yourself in 3-5 years...?",
            "category": "career-vision",
            "followUp": "That shows good forward thinking..."
        }
    ]
}

Rules:
- Generate exactly 5 technical questions relevant to "${track}" and skills: ${skillsText}
- Use exactly the same 10 behavioral questions provided above (same text, same id, same category)
- Each question MUST have a "followUp" string for conversational flow
- Technical difficulty should match the track's difficulty level
- Return ONLY JSON, no markdown, no code blocks`;

    try {
        const completion = await openai.chat.completions.create({
            model: 'gpt-4o-mini',
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.7,
            max_tokens: 3000
        });

        const content = completion.choices[0].message.content.trim();
        const jsonContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const result = JSON.parse(jsonContent);

        // Validate structure
        if (!result.technicalQuestions || !result.behavioralQuestions) {
            throw new Error('Invalid question structure returned');
        }

        if (result.behavioralQuestions.length !== 10) {
            throw new Error('Expected exactly 10 behavioral questions');
        }

        return result;
    } catch (error) {
        console.error('Error generating interview questions:', error.message);
        // Return fallback with behavioral questions
        return {
            technicalQuestions: getFallbackTechnicalQuestions(track),
            behavioralQuestions: BEHAVIORAL_QUESTIONS
        };
    }
}

function getFallbackTechnicalQuestions(track) {
    const fallbacks = {
        'Software Engineering': [
            { id: 'se1', question: 'Explain the difference between REST and GraphQL APIs.', category: 'technical', followUp: 'Good explanation! Let me dig deeper...' },
            { id: 'se2', question: 'What is Object-Oriented Programming and its 4 main principles?', category: 'technical', followUp: 'Nice overview! What about design patterns?' },
            { id: 'se3', question: 'How would you handle errors in a Node.js application?', category: 'technical', followUp: 'That\'s a solid approach. Let\'s discuss databases...' },
            { id: 'se4', question: 'What is the difference between SQL and NoSQL databases?', category: 'technical', followUp: 'Good distinction! What about scaling?' },
            { id: 'se5', question: 'Describe your experience with version control and Git workflows.', category: 'technical', followUp: 'Thanks for sharing!' }
        ],
        'DevOps': [
            { id: 'do1', question: 'What is Docker and why do we use containers?', category: 'technical', followUp: 'Great explanation! What about orchestration?' },
            { id: 'do2', question: 'Explain what CI/CD means and why it is important.', category: 'technical', followUp: 'Good insight! Which tools have you used?' },
            { id: 'do3', question: 'What is Kubernetes and how does it relate to Docker?', category: 'technical', followUp: 'Excellent! Let\'s talk about monitoring...' },
            { id: 'do4', question: 'What is Infrastructure as Code (IaC)?', category: 'technical', followUp: 'Good answer! What about cloud platforms?' },
            { id: 'do5', question: 'How do you monitor a production application?', category: 'technical', followUp: 'Thanks for that detailed answer!' }
        ],
        'Cybersecurity': [
            { id: 'cs1', question: 'What is the difference between authentication and authorization?', category: 'technical', followUp: 'Good distinction! What about MFA?' },
            { id: 'cs2', question: 'Explain what SQL injection is and how to prevent it.', category: 'technical', followUp: 'Correct! What about XSS?' },
            { id: 'cs3', question: 'What is a firewall and how does it work?', category: 'technical', followUp: 'Nice explanation! Let\'s discuss encryption...' },
            { id: 'cs4', question: 'What is encryption and why is it important?', category: 'technical', followUp: 'Good answer! What about hashing?' },
            { id: 'cs5', question: 'What is penetration testing?', category: 'technical', followUp: 'Thanks for that overview!' }
        ],
        'AI/ML': [
            { id: 'ai1', question: 'What is the difference between supervised and unsupervised learning?', category: 'technical', followUp: 'Good explanation! What about deep learning?' },
            { id: 'ai2', question: 'Explain what a neural network is in simple terms.', category: 'technical', followUp: 'Nice analogy! Let\'s discuss overfitting...' },
            { id: 'ai3', question: 'What is overfitting and how do you prevent it?', category: 'technical', followUp: 'Correct! What about underfitting?' },
            { id: 'ai4', question: 'What is the difference between classification and regression?', category: 'technical', followUp: 'Good distinction! What about NLP?' },
            { id: 'ai5', question: 'What is natural language processing (NLP)?', category: 'technical', followUp: 'Thanks for that answer!' }
        ]
    };

    return fallbacks[track] || fallbacks['Software Engineering'];
}

module.exports = {
    generateQuizQuestions,
    recommendTrack,
    generateLectureContent,
    generateInterviewQuestions,
    BEHAVIORAL_QUESTIONS
};
