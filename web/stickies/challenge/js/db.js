module.exports = {
  collections: {
    users: [
    { "id": 1, "username": "alice", "password": "sunshine42" },
    { "id": 2, "username": "bob", "password": "blueprint7" },
    { "id": 3, "username": "charlie", "password": "coffeehouse9" },
    { "id": 4, "username": "admin", "password": "paperclip7" }
    ],
    notes: [
    { "id": 1, "userId": 1, "title": "Shopping list", "body": "Milk, bread, coffee..." },
    { "id": 2, "userId": 1, "title": "Project ideas", "body": "Build something interesting..." },
    { "id": 3, "userId": 1, "title": "Weekend plans", "body": "Visit the market on Saturday." },
    { "id": 4, "userId": 2, "title": "Meeting notes", "body": "Discuss the next release..." },
    { "id": 5, "userId": 2, "title": "Development tasks", "body": "Review the pending pull requests." },
    { "id": 6, "userId": 3, "title": "Travel checklist", "body": "Passport, tickets, charger." },
    { "id": 7, "userId": 3, "title": "Book recommendations", "body": "Find a good mystery novel." },
    { "id": 8, "userId": 3, "title": "Personal reminders", "body": "Call home this weekend." },
    { "id": 9, "userId": 4, "title": "top_secret", "body": "", "isFlag": true }
    ]
  }
};
