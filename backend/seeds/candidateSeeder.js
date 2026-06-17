const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');
const User = require('../models/User');
const Track = require('../models/Track');
const CV = require('../models/CV');
const CompanyPreferences = require('../models/CompanyPreferences');
const CompanyHire = require('../models/CompanyHire');

dotenv.config({ path: path.join(__dirname, '../.env') });

const TRACKS = [
  'Software Engineering', 'DevOps', 'Cybersecurity', 'AI/ML',
  'Data Science & Analytics', 'Cloud Infrastructure', 'Mobile App Development',
  'Product Management', 'Quality Assurance', 'Data Engineering'
];

const SKILLS_BY_TRACK = {
  'Software Engineering': ['JavaScript', 'React', 'Node.js', 'TypeScript', 'PostgreSQL', 'Git', 'REST APIs', 'Docker', 'GraphQL', 'MongoDB', 'Next.js', 'Tailwind CSS'],
  'DevOps': ['Docker', 'Kubernetes', 'AWS', 'Terraform', 'CI/CD', 'Linux', 'Jenkins', 'Ansible', 'Prometheus', 'Helm', 'GitLab CI', 'ArgoCD'],
  'Cybersecurity': ['Penetration Testing', 'Wireshark', 'Nmap', 'Linux', 'Python', 'SIEM', 'Firewalls', 'Burp Suite', 'Metasploit', 'OSINT', 'Cryptography'],
  'AI/ML': ['Python', 'TensorFlow', 'PyTorch', 'Scikit-learn', 'Pandas', 'SQL', 'NLP', 'Computer Vision', 'Hugging Face', 'LangChain', 'RAG', 'OpenAI API'],
  'Data Science & Analytics': ['Python', 'SQL', 'Tableau', 'Power BI', 'Pandas', 'Statistics', 'Excel', 'R', 'Looker', 'Snowflake', 'Data Studio', 'A/B Testing'],
  'Cloud Infrastructure': ['AWS', 'Azure', 'GCP', 'Terraform', 'Docker', 'Kubernetes', 'Serverless', 'Cloud Security', 'Lambda', 'CloudFormation', 'VPC'],
  'Mobile App Development': ['Swift', 'Kotlin', 'React Native', 'Flutter', 'Firebase', 'iOS', 'Android', 'Dart', 'Jetpack Compose', 'SwiftUI', 'App Store Connect'],
  'Product Management': ['Agile', 'Scrum', 'Roadmap Planning', 'User Research', 'A/B Testing', 'Jira', 'Analytics', 'Wireframing', 'Figma', 'SQL', 'PRD Writing'],
  'Quality Assurance': ['Selenium', 'Jest', 'JUnit', 'Postman', 'API Testing', 'Test Automation', 'CI/CD', 'Jira', 'Cypress', 'Playwright', 'Load Testing'],
  'Data Engineering': ['Python', 'SQL', 'Apache Spark', 'Kafka', 'Airflow', 'Snowflake', 'ETL', 'dbt', 'BigQuery', 'Spark Streaming', 'Iceberg']
};

const UNIVERSITIES = [
  'Cairo University', 'Ain Shams University', 'Alexandria University', 'Mansoura University',
  'Zagazig University', 'Helwan University', 'Assiut University', 'Benha University',
  'KAU', 'GUC', 'Future University', 'AAST', 'MET', 'BUE', 'MISR International University'
];

const COMPANIES_DATA = [
  { name: 'TechCorp Egypt', industry: 'Software Development', size: '200-500', preferredSkills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL'], preferredTracks: ['Software Engineering'] },
  { name: 'CloudNative SaaS', industry: 'Cloud Services', size: '50-200', preferredSkills: ['AWS', 'Kubernetes', 'Terraform', 'Docker'], preferredTracks: ['Cloud Infrastructure', 'DevOps'] },
  { name: 'SecureNet', industry: 'Cybersecurity', size: '50-200', preferredSkills: ['Penetration Testing', 'SIEM', 'Python', 'Linux'], preferredTracks: ['Cybersecurity'] },
  { name: 'DataDriven Analytics', industry: 'Data & Analytics', size: '100-300', preferredSkills: ['Python', 'SQL', 'Tableau', 'Power BI'], preferredTracks: ['Data Science & Analytics'] },
  { name: 'AI Innovators', industry: 'Artificial Intelligence', size: '30-100', preferredSkills: ['Python', 'TensorFlow', 'PyTorch', 'NLP'], preferredTracks: ['AI/ML'] },
  { name: 'MobileFirst', industry: 'Mobile Development', size: '50-150', preferredSkills: ['Swift', 'Kotlin', 'React Native', 'Flutter'], preferredTracks: ['Mobile App Development'] },
  { name: 'DevOps Masters', industry: 'DevOps Consulting', size: '20-100', preferredSkills: ['Docker', 'Kubernetes', 'CI/CD', 'Linux'], preferredTracks: ['DevOps'] },
  { name: 'FullStack Factory', industry: 'Software Development', size: '100-300', preferredSkills: ['React', 'Node.js', 'TypeScript', 'MongoDB'], preferredTracks: ['Software Engineering'] },
  { name: 'QualityFirst QA', industry: 'Quality Assurance', size: '50-100', preferredSkills: ['Selenium', 'Test Automation', 'API Testing', 'Cypress'], preferredTracks: ['Quality Assurance'] },
  { name: 'DataFlow Pipes', industry: 'Data Engineering', size: '50-150', preferredSkills: ['Python', 'Apache Spark', 'Kafka', 'SQL'], preferredTracks: ['Data Engineering'] }
];

const FIRST_NAMES = ['Ahmed', 'Mohamed', 'Omar', 'Ali', 'Youssef', 'Abdelrahman', 'Mahmoud', 'Khaled', 'Mostafa', 'Amr', 'Nour', 'Sara', 'Mariam', 'Fatima', 'Layla', 'Reem', 'Dina', 'Hana', 'Salma', 'Nadia', 'Karim', 'Hassan', 'Mona', 'Ibrahim', 'Yara'];
const LAST_NAMES = ['Hassan', 'Ibrahim', 'Ahmed', 'Mohamed', 'Ali', 'Tarek', 'Sherif', 'Nasser', 'Ragab', 'Kamal', 'Zaki', 'Gamal', 'Farouk', 'Salem', 'Hussein', 'Elsaid', 'Shawky', 'Mahdy', 'Aziz', 'Fouad', 'Adel', 'Sabry', 'Ashraf', 'Lotfy'];

const EXPERIENCE_TITLES = {
  'Software Engineering': ['Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Software Engineer Intern'],
  'DevOps': ['DevOps Intern', 'Cloud Engineer', 'Platform Engineer'],
  'Cybersecurity': ['Security Analyst Intern', 'Penetration Tester', 'SOC Analyst'],
  'AI/ML': ['ML Engineer Intern', 'Data Scientist', 'AI Research Assistant'],
  'Data Science & Analytics': ['Data Analyst Intern', 'Business Intelligence Analyst', 'Data Scientist'],
  'Cloud Infrastructure': ['Cloud Engineer Intern', 'Solutions Architect', 'Cloud Support Engineer'],
  'Mobile App Development': ['Mobile Developer Intern', 'iOS Developer', 'Android Developer'],
  'Product Management': ['Product Manager Intern', 'Associate Product Manager', 'Business Analyst'],
  'Quality Assurance': ['QA Intern', 'Test Automation Engineer', 'QA Analyst'],
  'Data Engineering': ['Data Engineer Intern', 'Data Pipeline Engineer', 'ETL Developer']
};

const COMPANIES_LIST = [
  'Tech Solutions', 'StartupXYZ', 'Freelance', 'Open Source',
  'Vodafone Egypt', 'Orange Egypt', 'EFG Hermes', 'Careem',
  'Instabug', 'Swvl', 'Brimore', 'Paymob', 'Fawry', 'Halan'
];

function rand(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pickRand(arr, n) {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}

function randBetween(min, max) {
  return Math.random() * (max - min) + min;
}

function generateEmail(firstName, lastName, year) {
  const domains = ['gmail.com', 'outlook.com', 'yahoo.com', 'student.edu.eg'];
  const domain = rand(domains);
  const variations = [
    `${firstName.toLowerCase()}${lastName.toLowerCase()}${year}`,
    `${firstName.toLowerCase()}.${lastName.toLowerCase()}${year}`,
    `${firstName.toLowerCase()}${randInt(1, 99)}`,
    `${firstName.toLowerCase()[0]}${lastName.toLowerCase()}${year}`
  ];
  return rand(variations) + '@' + domain;
}

function generatePhone() {
  return '+20' + randInt(10, 15) + randInt(10000000, 99999999);
}

function generateAboutYou(track) {
  const templates = [
    `${track} enthusiast with hands-on project experience. Completed multiple real-world projects and ready to contribute to a dynamic team. Passionate about continuous learning and applying best practices.`,
    `Passionate about ${track}. Built several projects using modern tools and frameworks. Looking for an opportunity to grow and make an impact in a collaborative environment.`,
    `Recent graduate specializing in ${track}. Strong foundation in core concepts with practical experience through internships and personal projects. Eager to solve challenging problems.`,
    `${track} developer with a problem-solving mindset. Familiar with industry-standard tools and best practices. Strong communication skills and experience working in agile teams.`,
    `Dedicated ${track} professional with a track record of delivering high-quality work. Experienced in both independent and team-based projects. Always staying up-to-date with the latest trends.`
  ];
  return rand(templates);
}

function generateCVSummary(track) {
  const templates = [
    `Skilled ${track} graduate with strong technical abilities and a passion for building impactful solutions. Proficient in modern tools and frameworks with hands-on project experience.`,
    `Motivated ${track} professional seeking opportunities to apply technical expertise and grow within a dynamic organization. Experience delivering projects using agile methodologies.`,
    `Results-oriented ${track} specialist with a solid foundation in core concepts and practical application. Demonstrated ability to learn quickly and contribute effectively to team goals.`,
    `Innovative ${track} practitioner with experience in designing and implementing solutions. Committed to writing clean, maintainable code and following industry best practices.`,
    `Analytical and detail-oriented ${track} graduate with strong problem-solving skills. Proven ability to work collaboratively and deliver projects on time with high quality standards.`
  ];
  return rand(templates);
}

function generateExperience(trackName) {
  const titles = EXPERIENCE_TITLES[trackName] || ['Junior Developer', 'Intern'];
  const numExp = randInt(0, 3);
  const exps = [];
  for (let i = 0; i < numExp; i++) {
    const months = randInt(2, 12);
    exps.push({
      company: rand(COMPANIES_LIST),
      position: rand(titles),
      duration: `${months} months`,
      description: `Worked on ${rand(['web applications', 'mobile projects', 'data pipelines', 'cloud infrastructure', 'security audits', 'product features', 'test automation suites', 'ML models'])} using ${rand(['modern frameworks', 'industry tools', 'agile methodologies', 'cloud services'])}.`
    });
  }
  return exps;
}

function generateEducation(university, gradYear) {
  return [{
    school: university,
    degree: "Bachelor's",
    field: rand(['Computer Science', 'Software Engineering', 'Information Technology', 'Data Science', 'Computer Engineering', 'Information Systems']),
    year: String(gradYear)
  }];
}

function generateProjects(trackName) {
  const projectNames = {
    'Software Engineering': ['E-commerce Platform', 'Task Management App', 'Real-time Chat Application', 'Portfolio Website'],
    'DevOps': ['CI/CD Pipeline Automation', 'Kubernetes Cluster Setup', 'Infrastructure Monitoring System'],
    'Cybersecurity': ['Vulnerability Scanner', 'Network Traffic Analyzer', 'Password Manager'],
    'AI/ML': ['Image Classification Model', 'Sentiment Analysis Tool', 'Recommendation System', 'Chatbot'],
    'Data Science & Analytics': ['Sales Dashboard', 'Customer Segmentation Analysis', 'Predictive Analytics Model'],
    'Cloud Infrastructure': ['Multi-Cloud Deployment', 'Serverless API Gateway', 'Cloud Migration Toolkit'],
    'Mobile App Development': ['Fitness Tracker App', 'Food Delivery App', 'Social Media App'],
    'Product Management': ['Product Analytics Dashboard', 'User Research Platform', 'Feature Prioritization Tool'],
    'Quality Assurance': ['Test Automation Framework', 'Bug Tracking Dashboard', 'Performance Testing Suite'],
    'Data Engineering': ['Real-time Data Pipeline', 'Data Warehouse Model', 'ETL Orchestration System']
  };

  const names = projectNames[trackName] || ['Capstone Project', 'Personal Project'];
  const numProjects = randInt(0, 3);
  const projects = [];
  for (let i = 0; i < numProjects; i++) {
    const pName = rand(names);
    const techs = pickRand(SKILLS_BY_TRACK[trackName] || [], randInt(2, 5));
    projects.push({
      title: pName,
      description: `Built a ${pName.toLowerCase()} using ${techs.join(', ')}. Implemented core features, wrote tests, and deployed to production.`,
      technologies: techs,
      liveUrl: Math.random() > 0.5 ? `https://${pName.toLowerCase().replace(/\s+/g, '-')}.vercel.app` : '',
      githubUrl: Math.random() > 0.3 ? `https://github.com/student/${pName.toLowerCase().replace(/\s+/g, '-')}` : ''
    });
  }
  return projects;
}

function generateInterviewHistory(trackName) {
  const numInterviews = randInt(0, 4);
  const history = [];
  const difficulties = ['easy', 'medium', 'hard'];
  for (let i = 0; i < numInterviews; i++) {
    const overall = Math.round(randBetween(35, 95));
    const tech = Math.max(0, Math.min(100, overall + randInt(-15, 10)));
    const comm = Math.max(0, Math.min(100, overall + randInt(-10, 15)));
    const prob = Math.max(0, Math.min(100, overall + randInt(-12, 12)));
    const conf = Math.max(0, Math.min(100, overall + randInt(-8, 18)));
    const daysAgo = randInt(1, 120);
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);

    history.push({
      sessionId: new mongoose.Types.ObjectId(),
      track: trackName,
      overallScore: overall,
      technicalScore: tech,
      communicationScore: comm,
      problemSolvingScore: prob,
      confidenceScore: conf,
      completedAt: date
    });
  }
  return history;
}

async function seedCandidatesAndCompanies() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing seed data
    console.log('🗑️  Clearing existing users, CVs, CompanyPreferences, CompanyHires...');
    await User.deleteMany({ $or: [{ accountType: 'student' }, { accountType: 'company' }] });
    await CV.deleteMany({});
    await CompanyPreferences.deleteMany({});
    await CompanyHire.deleteMany({});

    // Get all tracks from DB
    const tracks = await Track.find({});
    const trackMap = {};
    tracks.forEach(t => trackMap[t.name] = t._id);

    // ── Seed Companies ──
    console.log('\n🏢 Seeding companies...');
    const companies = [];
    for (const comp of COMPANIES_DATA) {
      const user = new User({
        email: comp.name.toLowerCase().replace(/\s+/g, '') + '@company.com',
        password: '$2a$10$dummyhashfortemppassword1234567890',
        accountType: 'company',
        companyName: comp.name,
        industryType: comp.industry,
        companySize: comp.size,
        location: rand(['Cairo', 'Alexandria', 'Giza', 'Smart Village', 'Maadi', 'New Cairo']),
        description: `${comp.name} is a leading ${comp.industry} company in Egypt.`
      });
      await user.save();
      companies.push(user);

      await CompanyPreferences.create({
        companyId: user._id,
        preferredTracks: comp.preferredTracks,
        preferredSkills: comp.preferredSkills,
        industry: comp.industry
      });
    }
    console.log(`✅ Created ${companies.length} companies with preferences`);

    // ── Seed Candidates (65+) ──
    console.log('\n👤 Seeding candidates...');
    const candidates = [];
    let created = 0;

    for (let i = 0; i < 65; i++) {
      const firstName = rand(FIRST_NAMES);
      const lastName = rand(LAST_NAMES);
      const trackName = rand(TRACKS);
      const trackId = trackMap[trackName];
      const gradYear = randInt(2023, 2026);
      const email = generateEmail(firstName, lastName, gradYear);

      const lastInterviewScore = Math.random() > 0.25 ? randInt(30, 98) : null;
      const interviewHistory = lastInterviewScore ? generateInterviewHistory(trackName) : [];

      const user = new User({
        email,
        password: '$2a$10$dummyhashfortemppassword1234567890',
        accountType: 'student',
        fullName: `${firstName} ${lastName}`,
        university: rand(UNIVERSITIES),
        major: trackName,
        graduationYear: gradYear,
        phone: generatePhone(),
        aboutYou: generateAboutYou(trackName),
        recommendedTrack: trackId,
        quizCompleted: Math.random() > 0.15,
        isOnWorkHub: Math.random() > 0.1,
        workHubUploadedAt: Math.random() > 0.1 ? new Date(Date.now() - randInt(86400000, 86400000 * 60)) : null,
        connectedCandidates: [],
        lastInterviewScore,
        interviewHistory
      });
      await user.save();

      // Create CV with rich data
      const cvSkills = pickRand(SKILLS_BY_TRACK[trackName], randInt(4, 8));
      const cv = new CV({
        user: user._id,
        fullName: `${firstName} ${lastName}`,
        summary: generateCVSummary(trackName),
        skills: cvSkills,
        experiences: generateExperience(trackName),
        education: generateEducation(user.university, gradYear),
        projects: generateProjects(trackName),
        template: rand(['modern', 'classic', 'minimal'])
      });
      await cv.save();

      candidates.push(user);
      created++;
      if (created % 10 === 0) process.stdout.write(`  📝 Created ${created} candidates...\n`);
    }
    console.log(`✅ Created ${candidates.length} candidates with CVs`);

    // Count interview stats
    const withScores = candidates.filter(c => c.lastInterviewScore != null).length;
    const withHistory = candidates.filter(c => c.interviewHistory.length > 0).length;
    console.log(`   📊 ${withScores} have interview scores, ${withHistory} have interview history`);

    // ── Seed Hires (for recommendation signals) ──
    console.log('\n🎯 Seeding hire history...');

    for (const company of companies) {
      const prefs = await CompanyPreferences.findOne({ companyId: company._id });
      if (!prefs) continue;

      const numHires = randInt(3, 7);
      const shuffled = [...candidates].sort(() => Math.random() - 0.5);
      const hired = shuffled.slice(0, numHires);

      for (const candidate of hired) {
        try {
          const cv = await CV.findOne({ user: candidate._id });
          await CompanyHire.create({
            companyId: company._id,
            candidateId: candidate._id,
            track: candidate.major || 'Unknown',
            candidateSnapshot: {
              fullName: candidate.fullName,
              university: candidate.university,
              recommendedTrack: candidate.major,
              skills: cv ? cv.skills : []
            }
          });
        } catch (e) {
          // Duplicate skip
        }
      }
    }
    console.log(`✅ Created hire history for recommendation signals`);

    // ── Create some connections (for connectedCandidates) ──
    console.log('\n🔗 Creating company-candidate connections...');
    let connections = 0;
    for (const company of companies) {
      const numConnections = randInt(2, 6);
      const shuffled = [...candidates].sort(() => Math.random() - 0.5);
      const connected = shuffled.slice(0, numConnections);
      for (const candidate of connected) {
        await User.findByIdAndUpdate(company._id, {
          $addToSet: { connectedCandidates: candidate._id }
        });
        connections++;
      }
    }
    console.log(`✅ Created ${connections} company-candidate connections`);

    // ── Summary ──
    const companyCount = await User.countDocuments({ accountType: 'company' });
    const studentCount = await User.countDocuments({ accountType: 'student' });
    const cvCount = await CV.countDocuments();
    const hireCount = await CompanyHire.countDocuments();
    const workHubCount = await User.countDocuments({ accountType: 'student', isOnWorkHub: true });

    console.log('\n🎉 Seeding complete!');
    console.log(`   Companies: ${companyCount}`);
    console.log(`   Candidates: ${studentCount}`);
    console.log(`   On WorkHub: ${workHubCount}`);
    console.log(`   CVs: ${cvCount}`);
    console.log(`   Hires: ${hireCount}`);
    console.log(`   Connections: ${connections}`);

    mongoose.connection.close();
  } catch (error) {
    console.error('❌ Seeding error:', error);
    process.exit(1);
  }
}

seedCandidatesAndCompanies();
