const Roadmap = require('../models/Roadmap');
const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);

// Available Gemini models (as of 2024)
const AVAILABLE_MODELS = [
  "gemini-2.5-flash",
];

const generateRoadmap = async (req, res) => {
  try {
    const { domain } = req.body;

    if (!domain) {
      return res.status(400).json({ error: 'Domain is required' });
    }

    const prompt = `
      Create a structured learning roadmap for ${domain} with 8-12 key milestones/tasks.
      Return the response as a JSON object with this exact structure:
      {
        "title": "Learning Roadmap for [Domain]",
        "description": "Brief description of the roadmap",
        "tasks": [
          {"title": "Task 1", "order": 1},
          {"title": "Task 2", "order": 2}
        ]
      }
      Return ONLY JSON without any other text.
    `;

    let lastError = null;

    // Try each model until one works
    for (const modelName of AVAILABLE_MODELS) {
      try {
        console.log(`Trying model: ${modelName}`);
        
        const model = genAI.getGenerativeModel({ 
          model: modelName,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 1500,
          }
        });

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const aiResponse = response.text();
        
        console.log(`✅ Success with model: ${modelName}`);
        
        // Clean and parse response
        const cleanResponse = aiResponse.replace(/```json\n?|\n?```/g, '').trim();
        
        let roadmapData;
        try {
          roadmapData = JSON.parse(cleanResponse);
        } catch (parseError) {
          roadmapData = createFallbackRoadmap(domain);
        }

        roadmapData.domain = domain;
        return res.json(roadmapData);

      } catch (error) {
        console.log(`❌ Model ${modelName} failed: ${error.message}`);
        lastError = error;
        // Continue to next model
      }
    }

    // If all models failed, use fallback
    console.log('All models failed, using fallback');
    const fallbackRoadmap = createFallbackRoadmap(domain);
    res.json(fallbackRoadmap);

  } catch (error) {
    console.error('Final error:', error);
    const fallbackRoadmap = createFallbackRoadmap(req.body.domain || 'Programming');
    res.json(fallbackRoadmap);
  }
};

function createFallbackRoadmap(domain) {
  return {
    title: `Learning Roadmap for ${domain}`,
    description: `A comprehensive learning path for ${domain}`,
    domain: domain,
    tasks: [
      { title: `Learn ${domain} basics and fundamentals`, order: 1 },
      { title: "Set up development environment", order: 2 },
      { title: "Build first simple project", order: 3 },
      { title: "Learn intermediate concepts", order: 4 },
      { title: "Work on practical exercises", order: 5 },
      { title: "Build complex projects", order: 6 },
      { title: "Master advanced topics", order: 7 },
      { title: "Prepare for real-world applications", order: 8 }
    ]
  };
}



const saveRoadmap = async (req, res) => {
  try {
    const { domain, title, description, tasks } = req.body;

    const roadmap = new Roadmap({
      domain,
      title,
      description,
      tasks: tasks.map((task, index) => ({
        title: task.title,
        order: task.order || index + 1,
        completed: false
      }))
    });

    const savedRoadmap = await roadmap.save();
    res.status(201).json(savedRoadmap);
  } catch (error) {
    console.error('Save Roadmap Error:', error);
    res.status(500).json({ 
      error: 'Failed to save roadmap',
      details: error.message 
    });
  }
};

// Get all roadmaps
const getRoadmaps = async (req, res) => {
  try {
    const roadmaps = await Roadmap.find().sort({ createdAt: -1 });
    res.json(roadmaps);
  } catch (error) {
    console.error('Get Roadmaps Error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch roadmaps',
      details: error.message 
    });
  }
};

// Get single roadmap
const getRoadmap = async (req, res) => {
  try {
    const roadmap = await Roadmap.findById(req.params.id);
    if (!roadmap) {
      return res.status(404).json({ error: 'Roadmap not found' });
    }
    res.json(roadmap);
  } catch (error) {
    console.error('Get Roadmap Error:', error);
    res.status(500).json({ 
      error: 'Failed to fetch roadmap',
      details: error.message 
    });
  }
};

// Update task completion status
const updateTask = async (req, res) => {
  try {
    const { taskIndex, completed } = req.body;
    const roadmap = await Roadmap.findById(req.params.id);
    
    if (!roadmap) {
      return res.status(404).json({ error: 'Roadmap not found' });
    }

    if (taskIndex >= 0 && taskIndex < roadmap.tasks.length) {
      roadmap.tasks[taskIndex].completed = completed;
      roadmap.updatedAt = new Date();
      await roadmap.save();
      res.json(roadmap);
    } else {
      res.status(400).json({ error: 'Invalid task index' });
    }
  } catch (error) {
    console.error('Update Task Error:', error);
    res.status(500).json({ 
      error: 'Failed to update task',
      details: error.message 
    });
  }
};

// Delete roadmap
const deleteRoadmap = async (req, res) => {
  try {
    const roadmap = await Roadmap.findByIdAndDelete(req.params.id);
    if (!roadmap) {
      return res.status(404).json({ error: 'Roadmap not found' });
    }
    res.json({ message: 'Roadmap deleted successfully' });
  } catch (error) {
    console.error('Delete Roadmap Error:', error);
    res.status(500).json({ 
      error: 'Failed to delete roadmap',
      details: error.message 
    });
  }
};

module.exports = {
  generateRoadmap,
  saveRoadmap,
  getRoadmaps,
  getRoadmap,
  updateTask,
  deleteRoadmap
};