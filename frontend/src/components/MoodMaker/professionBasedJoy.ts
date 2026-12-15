export interface Profession {
  id: string;
  name: string;
  icon: string;
}

export const professions: Profession[] = [
  { id: "doctor", name: "Doctor", icon: "🩺" },
  { id: "engineer", name: "Engineer", icon: "⚙️" },
  { id: "software_developer", name: "Software Developer", icon: "💻" },
  { id: "businessman", name: "Businessman", icon: "💼" },
  { id: "student", name: "Student", icon: "📚" },
  { id: "teacher", name: "Teacher", icon: "👩‍🏫" },
  { id: "artist", name: "Artist", icon: "🎨" },
  { id: "chef", name: "Chef", icon: "👨‍🍳" },
  { id: "nurse", name: "Nurse", icon: "👩‍⚕️" },
  { id: "lawyer", name: "Lawyer", icon: "⚖️" },
  { id: "designer", name: "Designer", icon: "✏️" },
  { id: "writer", name: "Writer", icon: "✍️" },
  { id: "photographer", name: "Photographer", icon: "📸" },
  { id: "musician", name: "Musician", icon: "🎵" },
  { id: "athlete", name: "Athlete", icon: "🏃‍♂️" },
  { id: "freelancer", name: "Freelancer", icon: "💼" },
  { id: "entrepreneur", name: "Entrepreneur", icon: "🚀" },
  { id: "researcher", name: "Researcher", icon: "🔬" },
  { id: "other", name: "Other", icon: "🌟" }
];

export const professionBasedJoy = {
  doctor: [
    "Take a moment to appreciate how many lives you've touched today.",
    "Remember why you chose to heal - that passion still burns bright in you.",
    "Your compassion makes the world a better place, one patient at a time.",
    "Take a deep breath and remember: you're a real-life superhero.",
    "Write down one positive impact you made on someone's health today."
  ],
  engineer: [
    "Look around and appreciate the infrastructure that makes life possible.",
    "Sketch a simple design for something that could make life easier.",
    "Take pride in being a problem solver - the world needs your mind.",
    "Build something small with your hands, even if it's just with paper.",
    "Remember that every great structure started with a single idea."
  ],
  software_developer: [
    "Debug your stress by taking a 10-minute walk away from screens.",
    "Appreciate how your code touches lives across the digital world.",
    "Write a comment in your code thanking your future self.",
    "Take a moment to marvel at how far technology has come.",
    "Create something fun - even a simple 'Hello World' in a new language."
  ],
  businessman: [
    "Celebrate one small win from today, no matter how minor.",
    "Take a moment to appreciate your journey and how far you've come.",
    "Write down three things you're grateful for in your career.",
    "Network with someone new, even if it's just a friendly conversation.",
    "Plan one small act of kindness for a colleague or client."
  ],
  student: [
    "Celebrate the fact that you're growing your mind every single day.",
    "Take a break and do something that makes you laugh.",
    "Write down one interesting thing you learned recently.",
    "Organize your study space - a clean space brings peace of mind.",
    "Remember: every expert was once a beginner. You're on your way!"
  ],
  teacher: [
    "Think about one student whose life you've positively impacted.",
    "Take a moment to appreciate your role in shaping the future.",
    "Write a kind note to yourself - you deserve the same compassion you give.",
    "Learn something new today, just for the joy of learning.",
    "Remember that teaching is the profession that creates all other professions."
  ],
  artist: [
    "Create something small and beautiful, even if it's just a doodle.",
    "Look at the world around you and find one thing that inspires you.",
    "Appreciate the unique way you see and interpret the world.",
    "Visit an art gallery or look at beautiful artwork online.",
    "Remember that your creativity adds color to the world."
  ],
  chef: [
    "Cook something simple that brings you joy to make.",
    "Appreciate how you nourish people's bodies and souls through food.",
    "Try a new ingredient or flavor combination today.",
    "Share a favorite recipe with someone you care about.",
    "Remember that every meal you create is an act of love."
  ],
  nurse: [
    "Take a moment to appreciate your caring heart and healing hands.",
    "Remember that your presence alone brings comfort to those in need.",
    "Write down one way you made someone feel better today.",
    "Take care of yourself with the same compassion you show others.",
    "Know that you're an angel in scrubs, making miracles happen daily."
  ],
  lawyer: [
    "Remember that you fight for justice and make the world more fair.",
    "Take pride in being someone people turn to when they need help.",
    "Write down one case or situation where you truly made a difference.",
    "Take a moment to appreciate the complexity and beauty of the law.",
    "Remember that your work protects rights and freedoms for everyone."
  ],
  designer: [
    "Look around and appreciate good design in everyday objects.",
    "Sketch something beautiful, even if it's just for fun.",
    "Take inspiration from nature's perfect designs.",
    "Appreciate how your work makes the world more beautiful and functional.",
    "Create a mood board of things that inspire you right now."
  ],
  writer: [
    "Write down three things you're grateful for in beautiful prose.",
    "Read a poem or passage that moves you.",
    "Appreciate the power of words to change hearts and minds.",
    "Write a short letter to your future self.",
    "Remember that your words have the power to heal and inspire."
  ],
  photographer: [
    "Take a photo of something beautiful you notice today.",
    "Appreciate how you capture moments that would otherwise be lost.",
    "Look at the world through your photographer's eye - find the extraordinary in the ordinary.",
    "Share a favorite photo you've taken and remember why you love it.",
    "Remember that you're a keeper of memories and moments."
  ],
  musician: [
    "Play or hum a melody that brings you peace.",
    "Appreciate how music connects souls across all boundaries.",
    "Listen to a song that inspired you to pursue music.",
    "Remember that your music has the power to heal and unite.",
    "Create a simple rhythm with whatever's around you - music is everywhere."
  ],
  athlete: [
    "Appreciate what your body can do and treat it with kindness.",
    "Take a moment to feel grateful for your strength and endurance.",
    "Do a simple stretch or movement that feels good.",
    "Remember that discipline in sports teaches discipline in life.",
    "Celebrate your dedication to pushing limits and achieving goals."
  ],
  freelancer: [
    "Celebrate the freedom and flexibility you've created for yourself.",
    "Take pride in being your own boss and making your own path.",
    "Write down one skill you've developed through freelancing.",
    "Appreciate the variety and creativity in your work life.",
    "Remember that you're building something uniquely yours."
  ],
  entrepreneur: [
    "Celebrate your courage to turn dreams into reality.",
    "Take a moment to appreciate how far your vision has come.",
    "Write down one problem you're solving for the world.",
    "Remember that every 'no' brings you closer to the right 'yes'.",
    "Appreciate your resilience and ability to create from nothing."
  ],
  researcher: [
    "Appreciate how your curiosity drives human knowledge forward.",
    "Take a moment to marvel at one fascinating fact you've discovered.",
    "Remember that your work today might change tomorrow's world.",
    "Write down one question that excites you to explore.",
    "Celebrate being part of humanity's quest to understand everything."
  ],
  other: [
    "Appreciate the unique value you bring to whatever you do.",
    "Take pride in your individual journey and experiences.",
    "Write down one skill or talent that makes you special.",
    "Remember that every role in society matters and contributes.",
    "Celebrate the fact that you're exactly where you need to be right now."
  ]
};
