const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const Track = require('../models/Track');
const Course = require('../models/Course');
const Lecture = require('../models/Lecture');

// This tells dotenv exactly where to find .env
// No matter where you run the command from
dotenv.config({ path: path.join(__dirname, '../.env') });

// Debug: show if URI was found
console.log('MONGO_URI found:', process.env.MONGO_URI ? '✅ YES' : '❌ NO - Check .env file');
// Seed data for all 10 tracks
const tracksData = [
    {
        name: 'Software Engineering',
        slug: 'software-engineering',
        description: 'Learn to build scalable applications Using modern programming languages and frameworks. Master the art of software development from frontend to backend.',
        icon: '💻',
        color: '#3b82f6',
        difficulty: 'Beginner',
        estimatedDuration: '6 months',
        skillsGained: ['JavaScript', 'Python', 'React', 'Node.js', 'Databases', 'API Development', 'Testing', 'Version Control'],
        careerOpportunities: ['Full Stack Developer', 'Frontend Developer', 'Backend Developer', 'Software Engineer', 'Web Developer'],
        averageSalary: '$80,000 - $120,000',
        order: 1
    },
    {
        name: 'DevOps',
        slug: 'devops',
        description: 'Bridge the gap between development and operations. Learn automation, CI/CD, containerization, and cloud infrastructure management.',
        icon: '⚙️',
        color: '#10b981',
        difficulty: 'Intermediate',
        estimatedDuration: '5 months',
        skillsGained: ['Linux', 'Docker', 'Kubernetes', 'CI/CD', 'AWS/Azure', 'Terraform', 'Monitoring', 'Scripting'],
        careerOpportunities: ['DevOps Engineer', 'Site Reliability Engineer', 'Cloud Engineer', 'Infrastructure Engineer', 'Platform Engineer'],
        averageSalary: '$90,000 - $140,000',
        order: 2
    },
    {
        name: 'Cybersecurity',
        slug: 'cybersecurity',
        description: 'Protect systems and data from cyber threats. Learn ethical hacking, security protocols, threat detection, and incident response.',
        icon: '🔒',
        color: '#ef4444',
        difficulty: 'Intermediate',
        estimatedDuration: '6 months',
        skillsGained: ['Network Security', 'Penetration Testing', 'Encryption', 'Security Tools', 'Compliance', 'Threat Analysis', 'Incident Response'],
        careerOpportunities: ['Security Analyst', 'Penetration Tester', 'Security Engineer', 'SOC Analyst', 'Security Consultant'],
        averageSalary: '$85,000 - $130,000',
        order: 3
    },
    {
        name: 'AI/ML',
        slug: 'ai-ml',
        description: 'Build intelligent systems using artificial intelligence and machine learning. Learn neural networks, deep learning, and data science.',
        icon: '🤖',
        color: '#8b5cf6',
        difficulty: 'Advanced',
        estimatedDuration: '7 months',
        skillsGained: ['Python', 'Machine Learning', 'Deep Learning', 'Neural Networks', 'Data Analysis', 'TensorFlow', 'PyTorch', 'NLP'],
        careerOpportunities: ['ML Engineer', 'Data Scientist', 'AI Researcher', 'Computer Vision Engineer', 'NLP Engineer'],
        averageSalary: '$100,000 - $160,000',
        order: 4
    },
    {
        name: 'Data Science & Analytics',
        slug: 'data-science-analytics',
        description: 'Turn data into insights. Learn data analysis, visualization, statistics, and business intelligence to drive data-informed decisions.',
        icon: '📊',
        color: '#f59e0b',
        difficulty: 'Intermediate',
        estimatedDuration: '6 months',
        skillsGained: ['Python', 'SQL', 'Tableau', 'Power BI', 'Statistics', 'Data Visualization', 'Pandas', 'Excel'],
        careerOpportunities: ['Data Analyst', 'Business Analyst', 'BI Developer', 'Analytics Engineer', 'Data Consultant'],
        averageSalary: '$75,000 - $115,000',
        order: 5
    },
    {
        name: 'Cloud Infrastructure',
        slug: 'cloud-infrastructure',
        description: 'Master cloud computing with AWS, Azure, and GCP. Learn to design, deploy, and manage scalable cloud architectures.',
        icon: '☁️',
        color: '#06b6d4',
        difficulty: 'Intermediate',
        estimatedDuration: '6 months',
        skillsGained: ['AWS', 'Azure', 'GCP', 'Cloud Architecture', 'Serverless', 'Cloud Security', 'Cost Optimization', 'DevOps'],
        careerOpportunities: ['Cloud Architect', 'Cloud Engineer', 'Cloud Security Engineer', 'Solutions Architect', 'Cloud Consultant'],
        averageSalary: '$95,000 - $150,000',
        order: 6
    },
    {
        name: 'Mobile App Development',
        slug: 'mobile-app-development',
        description: 'Build native and cross-platform mobile applications. Learn iOS, Android, React Native, and Flutter for mobile career success.',
        icon: '📱',
        color: '#ec4899',
        difficulty: 'Intermediate',
        estimatedDuration: '6 months',
        skillsGained: ['Swift', 'Kotlin', 'React Native', 'Flutter', 'Mobile UI/UX', 'APIs', 'App Store Deployment', 'State Management'],
        careerOpportunities: ['Mobile Developer', 'iOS Developer', 'Android Developer', 'Flutter Developer', 'React Native Developer'],
        averageSalary: '$85,000 - $135,000',
        order: 7
    },
    {
        name: 'Product Management',
        slug: 'product-management',
        description: 'Lead product strategy and roadmap development. Learn Agile, user research, product analytics, and cross-functional team leadership.',
        icon: '🎯',
        color: '#6366f1',
        difficulty: 'Intermediate',
        estimatedDuration: '5 months',
        skillsGained: ['Product Strategy', 'Agile/Scrum', 'User Research', 'A/B Testing', 'Roadmap Planning', 'Stakeholder Management', 'Analytics', 'Wireframing'],
        careerOpportunities: ['Product Manager', 'Associate PM', 'Product Owner', 'Growth PM', 'Technical Product Manager'],
        averageSalary: '$90,000 - $145,000',
        order: 8
    },
    {
        name: 'Quality Assurance',
        slug: 'quality-assurance',
        description: 'Ensure software quality through systematic testing. Learn automated testing, QA methodology, and bug prevention strategies.',
        icon: '✅',
        color: '#22c55e',
        difficulty: 'Beginner',
        estimatedDuration: '5 months',
        skillsGained: ['Manual Testing', 'Selenium', 'JUnit', 'Test Automation', 'CI/CD Testing', 'Bug Tracking', 'QA Methodology', 'Performance Testing'],
        careerOpportunities: ['QA Engineer', 'Test Automation Engineer', 'SDET', 'QA Analyst', 'Quality Assurance Lead'],
        averageSalary: '$65,000 - $105,000',
        order: 9
    },
    {
        name: 'Data Engineering',
        slug: 'data-engineering',
        description: 'Build data pipelines and infrastructure. Learn ETL, data warehousing, streaming analytics, and big data technologies.',
        icon: '🔄',
        color: '#14b8a6',
        difficulty: 'Advanced',
        estimatedDuration: '7 months',
        skillsGained: ['Python', 'SQL', 'Apache Spark', 'Kafka', 'Airflow', 'Data Warehousing', 'ETL/ELT', 'Snowflake'],
        careerOpportunities: ['Data Engineer', 'ETL Developer', 'Data Platform Engineer', 'Analytics Engineer', 'Big Data Engineer'],
        averageSalary: '$95,000 - $155,000',
        order: 10
    }
];

// Courses for each track
const coursesData = {
    'Software Engineering': [
        {
            title: 'Programming Fundamentals',
            description: 'Master the basics of programming including variables, loops, functions, and data structures.',
            order: 1,
            duration: '3 weeks',
            difficulty: 'Beginner',
            prerequisites: [],
            learningOutcomes: ['Understand programming concepts', 'Write clean code', 'Solve algorithmic problems']
        },
        {
            title: 'Web Development Basics',
            description: 'Learn HTML, CSS, and JavaScript to build interactive websites.',
            order: 2,
            duration: '4 weeks',
            difficulty: 'Beginner',
            prerequisites: ['Programming Fundamentals'],
            learningOutcomes: ['Build responsive websites', 'DOM manipulation', 'CSS styling mastery']
        },
        {
            title: 'Frontend Framework (React)',
            description: 'Build modern single-page applications using React.js.',
            order: 3,
            duration: '4 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Web Development Basics'],
            learningOutcomes: ['Component-based architecture', 'State management', 'React hooks']
        },
        {
            title: 'Backend Development with Node.js',
            description: 'Create server-side applications and RESTful APIs using Node.js and Express.',
            order: 4,
            duration: '4 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Programming Fundamentals'],
            learningOutcomes: ['Build REST APIs', 'Handle authentication', 'Database integration']
        },
        {
            title: 'Database Design & SQL',
            description: 'Learn relational databases, SQL queries, and data modeling.',
            order: 5,
            duration: '3 weeks',
            difficulty: 'Intermediate',
            prerequisites: [],
            learningOutcomes: ['Database design', 'Complex SQL queries', 'Data normalization']
        },
        {
            title: 'Testing & Deployment',
            description: 'Write tests and deploy applications to production.',
            order: 6,
            duration: '2 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Backend Development with Node.js'],
            learningOutcomes: ['Unit and integration testing', 'CI/CD pipelines', 'Production deployment']
        }
    ],
    'DevOps': [
        {
            title: 'Linux Fundamentals',
            description: 'Master Linux command line, file systems, and shell scripting.',
            order: 1,
            duration: '3 weeks',
            difficulty: 'Beginner',
            prerequisites: [],
            learningOutcomes: ['Linux CLI proficiency', 'Bash scripting', 'System administration']
        },
        {
            title: 'Version Control with Git',
            description: 'Learn Git and GitHub for code collaboration and version management.',
            order: 2,
            duration: '2 weeks',
            difficulty: 'Beginner',
            prerequisites: [],
            learningOutcomes: ['Git workflows', 'Branching strategies', 'Collaboration']
        },
        {
            title: 'CI/CD Pipelines',
            description: 'Automate testing and deployment with continuous integration and delivery.',
            order: 3,
            duration: '3 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Version Control with Git'],
            learningOutcomes: ['Jenkins/GitHub Actions', 'Automated testing', 'Pipeline creation']
        },
        {
            title: 'Containerization with Docker',
            description: 'Package applications in containers for consistent deployment.',
            order: 4,
            duration: '3 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Linux Fundamentals'],
            learningOutcomes: ['Docker containers', 'Docker Compose', 'Container optimization']
        },
        {
            title: 'Kubernetes Orchestration',
            description: 'Deploy and manage containerized applications at scale with Kubernetes.',
            order: 5,
            duration: '4 weeks',
            difficulty: 'Advanced',
            prerequisites: ['Containerization with Docker'],
            learningOutcomes: ['Kubernetes architecture', 'Deployments and services', 'Scaling and monitoring']
        },
        {
            title: 'Cloud Platforms (AWS/Azure)',
            description: 'Deploy infrastructure on cloud platforms like AWS and Azure.',
            order: 6,
            duration: '4 weeks',
            difficulty: 'Intermediate',
            prerequisites: [],
            learningOutcomes: ['Cloud services', 'Infrastructure as Code', 'Cost optimization']
        }
    ],
    'Cybersecurity': [
        {
            title: 'Security Fundamentals',
            description: 'Learn the basics of cybersecurity, threats, and defense mechanisms.',
            order: 1,
            duration: '3 weeks',
            difficulty: 'Beginner',
            prerequisites: [],
            learningOutcomes: ['Security principles', 'Threat landscape', 'Risk management']
        },
        {
            title: 'Network Security',
            description: 'Secure network infrastructure and understand network protocols.',
            order: 2,
            duration: '4 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Security Fundamentals'],
            learningOutcomes: ['Network protocols', 'Firewalls and IDS', 'VPNs']
        },
        {
            title: 'Application Security',
            description: 'Identify and fix vulnerabilities in web and mobile applications.',
            order: 3,
            duration: '4 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Security Fundamentals'],
            learningOutcomes: ['OWASP Top 10', 'Secure coding', 'Vulnerability scanning']
        },
        {
            title: 'Penetration Testing',
            description: 'Learn ethical hacking techniques to test system security.',
            order: 4,
            duration: '5 weeks',
            difficulty: 'Advanced',
            prerequisites: ['Network Security', 'Application Security'],
            learningOutcomes: ['Penetration testing methodologies', 'Exploitation tools', 'Reporting']
        },
        {
            title: 'Threat Detection & Response',
            description: 'Monitor systems for threats and respond to security incidents.',
            order: 5,
            duration: '3 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Security Fundamentals'],
            learningOutcomes: ['SIEM tools', 'Incident response', 'Threat intelligence']
        },
        {
            title: 'Security Tools & Compliance',
            description: 'Use industry-standard security tools and understand compliance requirements.',
            order: 6,
            duration: '3 weeks',
            difficulty: 'Intermediate',
            prerequisites: [],
            learningOutcomes: ['Security tools mastery', 'Compliance frameworks', 'Auditing']
        }
    ],
    'AI/ML': [
        {
            title: 'Python for Machine Learning',
            description: 'Master Python programming with focus on data science libraries.',
            order: 1,
            duration: '4 weeks',
            difficulty: 'Beginner',
            prerequisites: [],
            learningOutcomes: ['Python fundamentals', 'NumPy and Pandas', 'Data manipulation']
        },
        {
            title: 'Mathematics for ML',
            description: 'Learn linear algebra, calculus, and statistics for machine learning.',
            order: 2,
            duration: '4 weeks',
            difficulty: 'Intermediate',
            prerequisites: [],
            learningOutcomes: ['Linear algebra', 'Probability & statistics', 'Calculus basics']
        },
        {
            title: 'Machine Learning Fundamentals',
            description: 'Understand core ML algorithms and techniques.',
            order: 3,
            duration: '5 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Python for Machine Learning', 'Mathematics for ML'],
            learningOutcomes: ['Supervised learning', 'Unsupervised learning', 'Model evaluation']
        },
        {
            title: 'Deep Learning & Neural Networks',
            description: 'Build neural networks and understand deep learning architectures.',
            order: 4,
            duration: '5 weeks',
            difficulty: 'Advanced',
            prerequisites: ['Machine Learning Fundamentals'],
            learningOutcomes: ['Neural network architectures', 'TensorFlow/PyTorch', 'CNN and RNN']
        },
        {
            title: 'Natural Language Processing',
            description: 'Process and analyze human language using NLP techniques.',
            order: 5,
            duration: '4 weeks',
            difficulty: 'Advanced',
            prerequisites: ['Deep Learning & Neural Networks'],
            learningOutcomes: ['Text processing', 'Sentiment analysis', 'Transformers']
        },
        {
            title: 'ML Projects & Deployment',
            description: 'Build end-to-end ML projects and deploy models to production.',
            order: 6,
            duration: '5 weeks',
            difficulty: 'Advanced',
            prerequisites: ['Machine Learning Fundamentals'],
            learningOutcomes: ['Project development', 'Model deployment', 'MLOps basics']
        }
    ],
    'Data Science & Analytics': [
        {
            title: 'Introduction to Data Analysis',
            description: 'Learn the fundamentals of data analysis with Python and Excel.',
            order: 1,
            duration: '3 weeks',
            difficulty: 'Beginner',
            prerequisites: [],
            learningOutcomes: ['Data analysis fundamentals', 'Python basics', 'Excel mastery']
        },
        {
            title: 'SQL for Data Analysis',
            description: 'Master SQL queries for data retrieval and manipulation.',
            order: 2,
            duration: '4 weeks',
            difficulty: 'Beginner',
            prerequisites: [],
            learningOutcomes: ['SQL queries', 'Data filtering', 'Aggregation functions']
        },
        {
            title: 'Data Visualization',
            description: 'Create compelling visualizations with Tableau and Power BI.',
            order: 3,
            duration: '4 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Introduction to Data Analysis'],
            learningOutcomes: ['Tableau dashboards', 'Power BI reports', 'Data storytelling']
        },
        {
            title: 'Statistical Analysis',
            description: 'Apply statistical methods to real-world data problems.',
            order: 4,
            duration: '4 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Introduction to Data Analysis'],
            learningOutcomes: ['Hypothesis testing', 'Regression analysis', 'Probability distributions']
        },
        {
            title: 'Pandas & NumPy',
            description: 'Advanced data manipulation with Python libraries.',
            order: 5,
            duration: '3 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Introduction to Data Analysis'],
            learningOutcomes: ['Pandas DataFrames', 'NumPy arrays', 'Data cleaning']
        },
        {
            title: 'Business Intelligence Projects',
            description: 'Build end-to-end BI solutions for business decisions.',
            order: 6,
            duration: '3 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Data Visualization', 'SQL for Data Analysis'],
            learningOutcomes: ['BI project lifecycle', 'Dashboard creation', 'Insight presentation']
        }
    ],
    'Cloud Infrastructure': [
        {
            title: 'Cloud Computing Fundamentals',
            description: 'Understand cloud concepts and service models.',
            order: 1,
            duration: '3 weeks',
            difficulty: 'Beginner',
            prerequisites: [],
            learningOutcomes: ['IaaS/PaaS/SaaS', 'Cloud deployment models', 'Multi-cloud basics']
        },
        {
            title: 'AWS Essentials',
            description: 'Core AWS services and infrastructure setup.',
            order: 2,
            duration: '4 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Cloud Computing Fundamentals'],
            learningOutcomes: ['EC2, S3, RDS', 'IAM and security', 'AWS CLI']
        },
        {
            title: 'Azure Fundamentals',
            description: 'Microsoft Azure services and implementation.',
            order: 3,
            duration: '4 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Cloud Computing Fundamentals'],
            learningOutcomes: ['Azure VMs', 'Azure Storage', 'Azure Active Directory']
        },
        {
            title: 'GCP Essentials',
            description: 'Google Cloud Platform core services.',
            order: 4,
            duration: '3 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Cloud Computing Fundamentals'],
            learningOutcomes: ['Compute Engine', 'Cloud Storage', 'BigQuery']
        },
        {
            title: 'Serverless Architecture',
            description: 'Design serverless applications with Lambda and Azure Functions.',
            order: 5,
            duration: '4 weeks',
            difficulty: 'Advanced',
            prerequisites: ['AWS Essentials'],
            learningOutcomes: ['Lambda functions', 'API Gateway', 'Event-driven architecture']
        },
        {
            title: 'Cloud Security & Cost Management',
            description: 'Secure cloud deployments and optimize costs.',
            order: 6,
            duration: '3 weeks',
            difficulty: 'Advanced',
            prerequisites: ['AWS Essentials', 'Azure Fundamentals'],
            learningOutcomes: ['Cloud security best practices', 'Cost optimization', 'Compliance']
        }
    ],
    'Mobile App Development': [
        {
            title: 'Mobile Development Fundamentals',
            description: 'Overview of mobile platforms and development approaches.',
            order: 1,
            duration: '2 weeks',
            difficulty: 'Beginner',
            prerequisites: [],
            learningOutcomes: ['iOS vs Android', 'Native vs Cross-platform', 'Mobile UI principles']
        },
        {
            title: 'Swift for iOS',
            description: 'Build iOS applications with Swift and Xcode.',
            order: 2,
            duration: '5 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Mobile Development Fundamentals'],
            learningOutcomes: ['Swift programming', 'UIKit basics', 'iOS project structure']
        },
        {
            title: 'Kotlin for Android',
            description: 'Create Android apps with Kotlin and Android Studio.',
            order: 3,
            duration: '5 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Mobile Development Fundamentals'],
            learningOutcomes: ['Kotlin syntax', 'Android SDK', 'Jetpack Compose']
        },
        {
            title: 'React Native',
            description: 'Build cross-platform apps with React Native.',
            order: 4,
            duration: '4 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['JavaScript knowledge'],
            learningOutcomes: ['React Native components', 'Navigation', 'Native modules']
        },
        {
            title: 'Flutter Development',
            description: 'Create beautiful cross-platform apps with Flutter.',
            order: 5,
            duration: '4 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Dart programming basics'],
            learningOutcomes: ['Flutter widgets', 'Dart language', 'State management']
        },
        {
            title: 'App Store Deployment',
            description: 'Publish and maintain mobile applications.',
            order: 6,
            duration: '2 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Swift for iOS', 'Kotlin for Android'],
            learningOutcomes: ['App Store submission', 'Play Store submission', 'CI/CD for mobile']
        }
    ],
    'Product Management': [
        {
            title: 'Product Management Fundamentals',
            description: 'Core PM skills, roles, and responsibilities.',
            order: 1,
            duration: '3 weeks',
            difficulty: 'Beginner',
            prerequisites: [],
            learningOutcomes: ['PM role definition', 'Product lifecycle', 'Stakeholder management']
        },
        {
            title: 'User Research & Validation',
            description: 'Conduct user research and validate product ideas.',
            order: 2,
            duration: '4 weeks',
            difficulty: 'Beginner',
            prerequisites: [],
            learningOutcomes: ['User interviews', 'Survey design', 'Prototype testing']
        },
        {
            title: 'Agile & Scrum',
            description: 'Agile methodologies for product development.',
            order: 3,
            duration: '3 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Product Management Fundamentals'],
            learningOutcomes: ['Scrum ceremonies', 'Sprint planning', 'Kanban basics']
        },
        {
            title: 'Product Analytics',
            description: 'Measure and analyze product performance.',
            order: 4,
            duration: '4 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['User Research & Validation'],
            learningOutcomes: ['Analytics tools', 'A/B testing', 'KPI definition']
        },
        {
            title: 'Roadmap Planning',
            description: 'Create and communicate product roadmaps.',
            order: 5,
            duration: '3 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Agile & Scrum'],
            learningOutcomes: ['Roadmap creation', 'Prioritization frameworks', 'Communication strategies']
        },
        {
            title: 'Growth & Product Strategy',
            description: 'Growth strategies and product-market fit.',
            order: 6,
            duration: '3 weeks',
            difficulty: 'Advanced',
            prerequisites: ['Product Analytics', 'Roadmap Planning'],
            learningOutcomes: ['Growth frameworks', 'Product-market fit', 'Scaling strategies']
        }
    ],
    'Quality Assurance': [
        {
            title: 'QA Fundamentals',
            description: 'Software quality principles and testing basics.',
            order: 1,
            duration: '2 weeks',
            difficulty: 'Beginner',
            prerequisites: [],
            learningOutcomes: ['Quality concepts', 'Testing lifecycle', 'Bug reporting']
        },
        {
            title: 'Manual Testing',
            description: 'Manual testing techniques and test case design.',
            order: 2,
            duration: '4 weeks',
            difficulty: 'Beginner',
            prerequisites: [],
            learningOutcomes: ['Test case writing', 'Test planning', 'Bug tracking']
        },
        {
            title: 'Test Automation Basics',
            description: 'Introduction to automated testing with Selenium.',
            order: 3,
            duration: '4 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['QA Fundamentals'],
            learningOutcomes: ['Selenium WebDriver', 'Automated test scripts', 'Test frameworks']
        },
        {
            title: 'API Testing',
            description: 'Test APIs and web services effectively.',
            order: 4,
            duration: '3 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Manual Testing'],
            learningOutcomes: ['REST API testing', 'Postman usage', 'API automation']
        },
        {
            title: 'Performance Testing',
            description: 'Load testing and performance analysis.',
            order: 5,
            duration: '3 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Test Automation Basics'],
            learningOutcomes: ['JMeter usage', 'Load testing', 'Performance metrics']
        },
        {
            title: 'CI/CD Testing Integration',
            description: 'Integrate testing into continuous integration pipelines.',
            order: 6,
            duration: '3 weeks',
            difficulty: 'Advanced',
            prerequisites: ['Test Automation Basics'],
            learningOutcomes: ['Jenkins integration', 'Automated pipelines', 'Quality gates']
        }
    ],
    'Data Engineering': [
        {
            title: 'Python for Data Engineering',
            description: 'Python essentials for data pipeline development.',
            order: 1,
            duration: '4 weeks',
            difficulty: 'Beginner',
            prerequisites: [],
            learningOutcomes: ['Python fundamentals', 'File handling', 'Scripting']
        },
        {
            title: 'SQL & Database Design',
            description: 'Advanced SQL and database architecture.',
            order: 2,
            duration: '4 weeks',
            difficulty: 'Beginner',
            prerequisites: [],
            learningOutcomes: ['Complex SQL queries', 'Database design', 'Data modeling']
        },
        {
            title: 'ETL & Data Pipelines',
            description: 'Build Extract-Transform-Load pipelines.',
            order: 3,
            duration: '5 weeks',
            difficulty: 'Intermediate',
            prerequisites: ['Python for Data Engineering'],
            learningOutcomes: ['Data extraction', 'Data transformation', 'Data loading']
        },
        {
            title: 'Apache Spark',
            description: 'Big data processing with Apache Spark.',
            order: 4,
            duration: '5 weeks',
            difficulty: 'Advanced',
            prerequisites: ['SQL & Database Design'],
            learningOutcomes: ['Spark DataFrames', 'Spark SQL', 'Distributed processing']
        },
        {
            title: 'Data Warehousing',
            description: 'Design and implement data warehouses.',
            order: 5,
            duration: '4 weeks',
            difficulty: 'Advanced',
            prerequisites: ['ETL & Data Pipelines'],
            learningOutcomes: ['Star schema', 'Dimension modeling', 'OLAP operations']
        },
        {
            title: 'Streaming Data & Real-time Analytics',
            description: 'Real-time data processing with Kafka and Flink.',
            order: 6,
            duration: '5 weeks',
            difficulty: 'Advanced',
            prerequisites: ['Apache Spark', 'ETL & Data Pipelines'],
            learningOutcomes: ['Kafka streams', 'Real-time processing', 'Stream analytics']
        }
    ]
};

// Generate lectures for each course (3-5 lectures per course)
function generateLectures(courseId, courseTitle) {
    const genericLectures = [
        { title: `Introduction to ${courseTitle}`, order: 1, duration: '45 min', topics: ['Overview', 'Objectives', 'Prerequisites'] },
        { title: 'Core Concepts', order: 2, duration: '60 min', topics: ['Fundamental principles', 'Key terminology', 'Basic examples'] },
        { title: 'Practical Applications', order: 3, duration: '60 min', topics: ['Real-world use cases', 'Best practices', 'Common patterns'] },
        { title: 'Hands-on Practice', order: 4, duration: '90 min', topics: ['Guided exercises', 'Code examples', 'Problem solving'] },
        { title: 'Advanced Topics & Next Steps', order: 5, duration: '45 min', topics: ['Advanced techniques', 'Further learning', 'Career paths'] }
    ];

    return genericLectures.map(lecture => ({
        course: courseId,
        ...lecture,
        keyPoints: [`Understanding ${courseTitle}`, 'Practical applications', 'Hands-on experience']
    }));
}

async function seedDatabase() {
    try {
        // Connect to MongoDB
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✅ Connected to MongoDB');

        // Clear existing data
        console.log('🗑️  Clearing existing data...');
        await Track.deleteMany({});
        await Course.deleteMany({});
        await Lecture.deleteMany({});

        // Insert tracks
        console.log('📚 Inserting tracks...');
        const tracks = await Track.insertMany(tracksData);
        console.log(`✅ Inserted ${tracks.length} tracks`);

        // Insert courses and lectures for each track
        let totalCourses = 0;
        let totalLectures = 0;

        for (const track of tracks) {
            console.log(`\n📖 Processing track: ${track.name}`);

            const trackCourses = coursesData[track.name];
            if (!trackCourses) continue;

            // Add track ID to each course
            const coursesWithTrack = trackCourses.map(course => ({
                ...course,
                track: track._id
            }));

            // Insert courses
            const insertedCourses = await Course.insertMany(coursesWithTrack);
            totalCourses += insertedCourses.length;
            console.log(`  ✅ Inserted ${insertedCourses.length} courses`);

            // Insert lectures for each course
            for (const course of insertedCourses) {
                const lectures = generateLectures(course._id, course.title);
                await Lecture.insertMany(lectures);
                totalLectures += lectures.length;
            }
            console.log(`  ✅ Inserted lectures for all courses`);
        }

        console.log(`\n🎉 Database seeding completed!`);
        console.log(`   Tracks: ${tracks.length}`);
        console.log(`   Courses: ${totalCourses}`);
        console.log(`   Lectures: ${totalLectures}`);

        mongoose.connection.close();
    } catch (error) {
        console.error('❌ Error seeding database:', error);
        process.exit(1);
    }
}

// Run the seed function
seedDatabase();
