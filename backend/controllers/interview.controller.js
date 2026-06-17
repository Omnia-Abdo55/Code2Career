const InterviewSession = require('../models/InterviewSession');
const Track = require('../models/Track');
const OpenAI = require('openai');
const { generateInterviewQuestions, BEHAVIORAL_QUESTIONS } = require('../services/openai.service');
const User = require('../models/User');
const CV = require('../models/CV');

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Legacy technical-only questions (used as fallback when AI is unavailable)
const LEGACY_TECHNICAL_QUESTIONS = {
    'Software Engineering': [
        { id: 'se1', question: 'Explain the difference between REST and GraphQL APIs.', category: 'technical' },
        { id: 'se2', question: 'What is the difference between SQL and NoSQL databases?', category: 'technical' },
        { id: 'se3', question: 'What is Object-Oriented Programming and its 4 main principles?', category: 'technical' },
        { id: 'se4', question: 'How would you handle errors in a Node.js application?', category: 'technical' },
        { id: 'se5', question: 'What is version control and why is Git important?', category: 'technical' }
    ],
    'DevOps': [
        { id: 'do1', question: 'What is Docker and why do we use containers?', category: 'technical' },
        { id: 'do2', question: 'Explain what CI/CD means and why it is important.', category: 'technical' },
        { id: 'do3', question: 'What is Kubernetes and how does it relate to Docker?', category: 'technical' },
        { id: 'do4', question: 'What is Infrastructure as Code (IaC)?', category: 'technical' },
        { id: 'do5', question: 'How do you monitor a production application?', category: 'technical' }
    ],
    'Cybersecurity': [
        { id: 'cs1', question: 'What is the difference between authentication and authorization?', category: 'technical' },
        { id: 'cs2', question: 'Explain what SQL injection is and how to prevent it.', category: 'technical' },
        { id: 'cs3', question: 'What is a firewall and how does it work?', category: 'technical' },
        { id: 'cs4', question: 'What is encryption and why is it important?', category: 'technical' },
        { id: 'cs5', question: 'What is penetration testing?', category: 'technical' }
    ],
    'AI/ML': [
        { id: 'ai1', question: 'What is the difference between supervised and unsupervised learning?', category: 'technical' },
        { id: 'ai2', question: 'Explain what a neural network is in simple terms.', category: 'technical' },
        { id: 'ai3', question: 'What is overfitting and how do you prevent it?', category: 'technical' },
        { id: 'ai4', question: 'What is the difference between classification and regression?', category: 'technical' },
        { id: 'ai5', question: 'What is natural language processing (NLP)?', category: 'technical' }
    ],
    'Data Science & Analytics': [
        { id: 'dsa1', question: 'What is the difference between data analysis and data science?', category: 'technical' },
        { id: 'dsa2', question: 'Explain what a pivot table is and when you would use one.', category: 'technical' },
        { id: 'dsa3', question: 'What is the purpose of data normalization?', category: 'technical' },
        { id: 'dsa4', question: 'What Python libraries do you use for data analysis?', category: 'technical' },
        { id: 'dsa5', question: 'How do you handle missing or incomplete data in a dataset?', category: 'technical' }
    ],
    'Cloud Infrastructure': [
        { id: 'ci1', question: 'What is the difference between IaaS, PaaS, and SaaS?', category: 'technical' },
        { id: 'ci2', question: 'Explain what an EC2 instance is in AWS.', category: 'technical' },
        { id: 'ci3', question: 'What is auto-scaling and why is it useful?', category: 'technical' },
        { id: 'ci4', question: 'What is the difference between monolithic and microservices architecture?', category: 'technical' },
        { id: 'ci5', question: 'What is a CDN and how does it improve performance?', category: 'technical' }
    ],
    'Mobile App Development': [
        { id: 'ma1', question: 'What is the difference between native and cross-platform mobile development?', category: 'technical' },
        { id: 'ma2', question: 'Explain the iOS app lifecycle.', category: 'technical' },
        { id: 'ma3', question: 'What is the purpose of state management in mobile apps?', category: 'technical' },
        { id: 'ma4', question: 'What is the difference between Swift and Kotlin?', category: 'technical' },
        { id: 'ma5', question: 'How do you persist data locally on a mobile device?', category: 'technical' }
    ],
    'Product Management': [
        { id: 'pm1', question: 'What is the difference between a product vision and a product strategy?', category: 'technical' },
        { id: 'pm2', question: 'Explain what a user persona is and how you create one.', category: 'technical' },
        { id: 'pm3', question: 'What is Agile methodology and what are its core principles?', category: 'technical' },
        { id: 'pm4', question: 'How do you prioritize features on a product roadmap?', category: 'technical' },
        { id: 'pm5', question: 'What metrics would you track to measure product success?', category: 'technical' }
    ],
    'Quality Assurance': [
        { id: 'qa1', question: 'What is the difference between black box and white box testing?', category: 'technical' },
        { id: 'qa2', question: 'Explain what test case documentation includes.', category: 'technical' },
        { id: 'qa3', question: 'What is regression testing and when should it be performed?', category: 'technical' },
        { id: 'qa4', question: 'What is the difference between manual and automated testing?', category: 'technical' },
        { id: 'qa5', question: 'What is Selenium WebDriver and what is it used for?', category: 'technical' }
    ],
    'Data Engineering': [
        { id: 'de1', question: 'What is the difference between ETL and ELT?', category: 'technical' },
        { id: 'de2', question: 'Explain what Apache Spark is and why it is used.', category: 'technical' },
        { id: 'de3', question: 'What is a data warehouse and how does it differ from a data lake?', category: 'technical' },
        { id: 'de4', question: 'What is streaming data processing?', category: 'technical' },
        { id: 'de5', question: 'Explain the concept of partitioning in data engineering.', category: 'technical' }
    ]
};

// Helper to generate AI responses for slash commands
async function generateCommandResponse(questionText, commandType) {
    let systemPrompt = '';

    switch (commandType) {
        case 'clarify':
            systemPrompt = `You are an AI Interview Coach. The candidate asked for clarification on this question:
"${questionText}"

Provide a rephrased version that gives no additional advantage. Do NOT:
- Give examples of what a good answer would contain
- Reveal the expected answer structure
- Simplify the question so it's easier

Do:
- Rephrase in different words
- Break down complex terms
- Clarify what is being asked for

Keep it brief (1-2 sentences).`;
            break;

        case 'hint':
            systemPrompt = `You are an AI Interview Coach. The candidate asked for a hint on this question:
"${questionText}"

Give a subtle clue that guides thinking without revealing the answer. Do NOT:
- State the answer directly
- Give the exact structure expected
- Make it trivially easy

Do:
- Point to a relevant concept
- Suggest an angle of approach
- Keep it genuinely cryptic

Keep it to 1-2 sentences.`;
            break;

        case 'examples':
            systemPrompt = `You are an AI Interview Coach. The candidate asked for a real-world example related to this question:
"${questionText}"

Provide ONE concrete, relatable example from industry or daily life that illustrates the concept without answering the question itself.

Do NOT:
- Use the example to reveal the answer
- Make it trivially map to the expected answer

Keep it brief (2-3 sentences).`;
            break;
    }

    try {
        const completion = await openai.chat.completions.create({
            model: 'gpt-4o',
            messages: [{ role: 'user', content: systemPrompt }],
            temperature: 0.7,
            max_tokens: 200
        });
        return completion.choices[0].message.content.trim();
    } catch (aiError) {
        console.error('AI command response error:', aiError.message);
        return 'Sorry, I couldn\'t generate a response. Please try again.';
    }
}

// Start interview
exports.startInterview = async (req, res) => {
    try {
        const { track: requestedTrack, difficulty } = req.body;

        // Valid tracks (expanded to 10)
        const validTracks = [
            'Software Engineering',
            'DevOps',
            'Cybersecurity',
            'AI/ML',
            'Data Science & Analytics',
            'Cloud Infrastructure',
            'Mobile App Development',
            'Product Management',
            'Quality Assurance',
            'Data Engineering'
        ];

        if (!requestedTrack || !validTracks.includes(requestedTrack)) {
            return res.status(400).json({
                message: `Invalid track. Choose: ${validTracks.join(', ')}`
            });
        }

        // Get user's recommended track (fallback to requested)
        let track = requestedTrack;
        let userSkills = [];

        if (req.user && req.userId) {
            try {
                const user = await User.findById(req.userId);
                if (user && user.recommendedTrack) {
                    // If user has a recommended track, use it
                    const recommended = await Track.findById(user.recommendedTrack);
                    if (recommended) {
                        track = recommended.name;
                    }
                }

                // Also try to get skills from CV
                const cv = await CV.findOne({ user: req.userId });
                if (cv && cv.skills && cv.skills.length > 0) {
                    userSkills = cv.skills;
                }
            } catch (err) {
                console.log('Could not fetch user profile/CV for interview:', err.message);
            }
        }

        let technicalQuestions = [];
        let behavioralQuestions = [...BEHAVIORAL_QUESTIONS];

        // Try to generate AI-powered questions
        try {
            if (process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.includes('your-openai-api-key')) {
                const questionResult = await generateInterviewQuestions(track, userSkills);
                if (questionResult && questionResult.technicalQuestions && questionResult.behavioralQuestions) {
                    technicalQuestions = questionResult.technicalQuestions;
                    behavioralQuestions = questionResult.behavioralQuestions;
                } else {
                    throw new Error('Invalid AI question response');
                }
            } else {
                throw new Error('No OpenAI API key');
            }
        } catch (aiError) {
            console.log('Using fallback questions for interview:', aiError.message);
            technicalQuestions = LEGACY_TECHNICAL_QUESTIONS[track] || LEGACY_TECHNICAL_QUESTIONS['Software Engineering'];
        }

        // Combine technical + behavioral questions for the interview
        const allQuestions = [...technicalQuestions, ...behavioralQuestions];

        const session = await InterviewSession.create({
            userId: req.userId,
            track,
            difficulty: difficulty || 'medium',
            questions: allQuestions.map(q => ({
                questionId: q.id,
                question: q.question,
                category: q.category,
                answer: '',
                score: null
            })),
            status: 'in-progress'
        });

        // Return first question (always start with technical)
        const firstQ = allQuestions[0];
        res.json({
            sessionId: session._id,
            track,
            totalQuestions: allQuestions.length,
            currentQuestion: 1,
            question: {
                questionId: firstQ.id || firstQ.questionId,
                question: firstQ.question,
                category: firstQ.category
            },
            questionType: 'technical'
        });
    } catch (error) {
        console.error('Start interview error:', error);
        res.status(500).json({ message: 'Failed to start interview' });
    }
};

// Submit answer
exports.submitAnswer = async (req, res) => {
    try {
        const { sessionId, questionId, answer } = req.body;

        if (!sessionId || !questionId || !answer) {
            return res.status(400).json({
                message: 'sessionId, questionId, and answer are required'
            });
        }

        const session = await InterviewSession.findById(sessionId);
        if (!session) {
            return res.status(404).json({ message: 'Session not found' });
        }

        // Find the question in session and record the answer
        const questionInSession = session.questions.find(
            q => q.questionId === questionId
        );

        if (!questionInSession) {
            return res.status(404).json({ message: 'Question not found in session' });
        }

        if (questionInSession.answer) {
            return res.status(400).json({ message: 'Already answered' });
        }

        // Record the answer
        questionInSession.answer = answer;
        await session.save();

        const totalQuestions = session.questions.length;
        const answeredCount = session.questions.filter(q => q.answer).length;

        // Check if interview is complete
        if (answeredCount >= totalQuestions) {
            return res.json({
                isComplete: true,
                answeredCount,
                totalQuestions
            });
        }

        // Get next unanswered question
        const nextQuestionIndex = session.questions.findIndex(q => !q.answer);
        const nextQuestion = session.questions[nextQuestionIndex];

        res.json({
            isComplete: false,
            currentQuestion: nextQuestionIndex + 1,
            totalQuestions,
            question: {
                questionId: nextQuestion.questionId,
                question: nextQuestion.question,
                category: nextQuestion.category
            },
            questionType: nextQuestion.category === 'technical' ? 'technical' : 'behavioral'
        });
    } catch (error) {
        console.error('Submit answer error:', error);
        res.status(500).json({ message: 'Failed to submit answer' });
    }
};

// Handle slash commands
exports.handleCommand = async (req, res) => {
    try {
        const { sessionId, questionId, command } = req.body;

        if (!sessionId || !questionId || !command) {
            return res.status(400).json({
                message: 'sessionId, questionId, and command are required'
            });
        }

        const session = await InterviewSession.findById(sessionId);
        if (!session) {
            return res.status(404).json({ message: 'Session not found' });
        }

        // Find current question
        const questionInSession = session.questions.find(
            q => q.questionId === questionId
        );

        if (!questionInSession) {
            return res.status(404).json({ message: 'Question not found in session' });
        }

        const questionText = questionInSession.question;
        let response = '';
        let penalty = 0;

        switch (command.toLowerCase()) {
            case 'clarify':
                response = await generateCommandResponse(questionText, 'clarify');
                break;

            case 'hint':
                response = await generateCommandResponse(questionText, 'hint');
                penalty = -5;
                // Apply penalty to final score
                session.finalScore = Math.max(0, (session.finalScore || 100) + penalty);
                // Log command usage
                session.commandLog.push({
                    command: 'hint',
                    questionId,
                    penalty
                });
                await session.save();
                break;

            case 'skip':
                response = "Question skipped. Let's move to the next one.";
                penalty = -10;
                // Apply penalty to final score
                session.finalScore = Math.max(0, (session.finalScore || 100) + penalty);
                // Log command usage
                session.commandLog.push({
                    command: 'skip',
                    questionId,
                    penalty
                });
                await session.save();
                break;

            case 'examples':
                response = await generateCommandResponse(questionText, 'examples');
                break;

            case 'help':
                response = `Available commands:
💡 /clarify  — Rephrase the question differently
📝 /hint     — Get a subtle clue (-5 pts per use)
⏭️ /skip     — Skip to next question (-10 pts per use)
🌐 /examples — See a real-world example
❓ /help     — Show this list`;
                break;

            default:
                return res.status(400).json({ message: 'Unknown command' });
        }

        res.json({ response, command, penalty });

    } catch (error) {
        console.error('Handle command error:', error);
        res.status(500).json({ message: 'Failed to process command' });
    }
};

// Get result with AI evaluation
exports.getResult = async (req, res) => {
    try {
        const { sessionId } = req.params;

        const session = await InterviewSession.findById(sessionId);
        if (!session) {
            return res.status(404).json({ message: 'Session not found' });
        }

        // Build Q&A text from session's stored questions
        const qaText = session.questions.map((q, index) => {
            return `Q${index + 1} [${q.category}]: ${q.question}\nAnswer: ${q.answer || 'No answer provided'}`;
        }).join('\n\n');

        // Separate technical and behavioral scores
        const technicalQuestions = session.questions.filter(q => q.category === 'technical');
        const behavioralQuestions = session.questions.filter(q => q.category !== 'technical');

        let evaluation;

        try {
            const prompt = `You are a strict, professional technical interviewer evaluating a candidate for a ${session.track} position.

EVALUATION RULES:
- Be HONEST and CRITICAL in your assessment. Do NOT inflate scores.
- If answers are vague, superficial, or lack substance, score accordingly (0-60 range).
- Only praise genuine strengths. Generic or fluff answers deserve low scores.
- Technical answers must show depth, specificity, and hands-on experience.
- Identify REAL weaknesses, not polite suggestions.
- Be professional but direct. No excessive encouragement.

Interview Track: ${session.track}
Total Questions: ${session.questions.length} (${technicalQuestions.length} technical, ${behavioralQuestions.length} behavioral)

Answers provided:
${qaText}
${session.commandLog && session.commandLog.length > 0 ? `\nCommand usage (may indicate struggling): ${session.commandLog.map(c => `${c.command}(${c.penalty}pts)`).join(', ')}` : ''}

Return ONLY valid JSON with this exact structure:
{
    "overallScore": 0-100,
    "technicalScore": 0-100,
    "communicationScore": 0-100,
    "problemSolvingScore": 0-100,
    "confidenceScore": 0-100,
    "technicalStrengths": ["specific strength 1", "specific strength 2"],
    "technicalImprovements": ["specific weakness 1", "specific weakness 2"],
    "behavioralStrengths": ["specific strength 1", "specific strength 2"],
    "behavioralImprovements": ["specific weakness 1", "specific weakness 2"],
    "recommendation": "2-3 sentences. Be direct: state whether they are ready, need work, or are not recommended."
}

Score guidelines:
- 80-100: Exceptional, hireable level
- 60-79: Adequate but needs improvement
- 40-59: Below expectations, significant gaps
- 0-39: Not ready, fundamental issues

Respond with JSON only, no markdown, no explanations.`;

            const completion = await openai.chat.completions.create({
                model: 'gpt-4o-mini',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.3,
                max_tokens: 600
            });

            const content = completion.choices[0].message.content
                .trim()
                .replace(/```json\n?/g, '')
                .replace(/```\n?/g, '')
                .trim();

            evaluation = JSON.parse(content);
        } catch (aiError) {
            console.log('Using basic scoring fallback');
            const answeredQuestions = session.questions.filter(q => q.answer && q.answer.trim().length > 0);
            const totalLength = answeredQuestions.reduce((sum, q) => sum + (q.answer?.length || 0), 0);
            const avgLength = totalLength / (answeredQuestions.length || 1);

            // Harsh scoring based on answer length alone - short answers = low score
            let score;
            if (avgLength < 30) {
                score = Math.min(Math.round(avgLength), 35); // Very short, very low
            } else if (avgLength < 80) {
                score = Math.min(Math.round(avgLength / 2), 55); // Brief, below adequate
            } else {
                score = Math.min(Math.round(avgLength / 2.5), 70); // Decent but not great
            }

            const commandPenalty = session.commandLog
                ? session.commandLog.reduce((sum, c) => sum + Math.abs(c.penalty), 0)
                : 0;
            score = Math.max(0, score - commandPenalty);

            evaluation = {
                overallScore: score,
                technicalScore: score,
                communicationScore: Math.min(score + (avgLength > 50 ? 5 : -5), 100),
                problemSolvingScore: score,
                confidenceScore: Math.min(score + (avgLength > 100 ? 5 : -5), 100),
                technicalStrengths: answeredQuestions.length < 3 ? ['Minimal responses provided'] : ['Adequate completion of questions'],
                technicalImprovements: ['Answers lack depth, specificity, and concrete examples. Expand on technical concepts with real-world applications.'],
                behavioralStrengths: answeredQuestions.length >= 10 ? ['Completed majority of behavioral questions'] : ['Partial engagement with behavioral questions'],
                behavioralImprovements: ['Responses are brief and lack personal anecdotes. Add specific examples from your experience to demonstrate skills.'],
                recommendation: score < 40
                    ? `Score ${score}/100 indicates significant preparation needed. Focus on understanding core technical concepts deeply and practice articulating answers with specific examples before re-interviewing.`
                    : score < 60
                    ? `Score ${score}/100 shows adequate but improvable skills. Continue practicing mock interviews, focus on providing concrete examples and demonstrating hands-on experience.`
                    : `Score ${score}/100 is acceptable. Continue building on your strengths while addressing the identified improvement areas for better performance.`
        };
        }

        session.finalScore = evaluation.overallScore;
        session.status = 'completed';
        session.evaluation = {
          overallScore: evaluation.overallScore,
          technicalScore: evaluation.technicalScore,
          communicationScore: evaluation.communicationScore,
          problemSolvingScore: evaluation.problemSolvingScore,
          confidenceScore: evaluation.confidenceScore,
          technicalStrengths: evaluation.technicalStrengths,
          technicalImprovements: evaluation.technicalImprovements,
          behavioralStrengths: evaluation.behavioralStrengths,
          behavioralImprovements: evaluation.behavioralImprovements,
          recommendation: evaluation.recommendation
        };
        await session.save();

        // Save evaluation to user profile
        try {
            const user = await User.findById(session.userId);
            if (user) {
                user.interviewHistory.push({
                    sessionId: session._id,
                    track: session.track,
                    overallScore: evaluation.overallScore,
                    technicalScore: evaluation.technicalScore,
                    communicationScore: evaluation.communicationScore,
                    problemSolvingScore: evaluation.problemSolvingScore,
                    confidenceScore: evaluation.confidenceScore,
                    completedAt: new Date()
                });
                user.lastInterviewScore = evaluation.overallScore;
                await user.save();
                console.log('✅ Interview result saved to user profile');
            }
        } catch (saveError) {
            console.error('Failed to save interview result to user:', saveError.message);
        }

        res.json({
            session: {
                id: session._id,
                track: session.track,
                totalQuestions: session.questions.length,
                technicalQuestions: technicalQuestions.length,
                behavioralQuestions: behavioralQuestions.length
            },
            evaluation
        });
    } catch (error) {
        console.error('Get result error:', error);
        res.status(500).json({ message: 'Failed to get result' });
    }
};

// Get interview history (completed only)
exports.getHistory = async (req, res) => {
    try {
        const sessions = await InterviewSession.find({
            userId: req.userId,
            status: 'completed'
        })
        .select('track difficulty finalScore status questions commandLog evaluation createdAt')
        .sort({ createdAt: -1 })
        .lean();

        const history = sessions.map(s => ({
            id: s._id,
            track: s.track,
            difficulty: s.difficulty,
            finalScore: s.finalScore,
            status: s.status,
            totalQuestions: s.questions.length,
            answeredCount: s.questions.filter(q => q.answer).length,
            completedAt: s.createdAt,
            skillScores: s.evaluation ? {
                technical: s.evaluation.technicalScore,
                communication: s.evaluation.communicationScore,
                problemSolving: s.evaluation.problemSolvingScore,
                confidence: s.evaluation.confidenceScore
            } : null
        }));

        res.json({ history });
    } catch (error) {
        console.error('Get interview history error:', error);
        res.status(500).json({ message: 'Failed to get interview history' });
    }
};

// Get full session detail with Q&A and evaluation
exports.getSessionDetail = async (req, res) => {
    try {
        const { sessionId } = req.params;

        const session = await InterviewSession.findOne({
            _id: sessionId,
            userId: req.userId
        }).lean();

        if (!session) {
            return res.status(404).json({ message: 'Session not found' });
        }

        res.json({ session });
    } catch (error) {
        console.error('Get session detail error:', error);
        res.status(500).json({ message: 'Failed to get session details' });
    }
};