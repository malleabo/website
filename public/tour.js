/* The model's real answers to the tour's requests. Made by `npm run record`: don't edit by hand. */
export default [
 {
  "text": "show reviews and hide the map",
  "out": {
   "kind": "do",
   "label": "Show Reviews. Remove World map",
   "ops": [
    {
     "op": "insert",
     "id": "reviews",
     "type": "Reviews",
     "after": "start"
    },
    {
     "op": "remove",
     "id": "map"
    }
   ],
   "p": 0.5117034457799999,
   "how": [
    {
     "title": "What should happen?",
     "of": 12,
     "picks": [
      [
       "remove",
       68
      ],
      [
       "show",
       17
      ],
      [
       "unpin",
       2
      ]
     ]
    },
    {
     "title": "Which one on the screen?",
     "of": 12,
     "picks": [
      [
       "map",
       93
      ],
      [
       "(absent)",
       3
      ],
      [
       "(that)",
       1
      ]
     ]
    }
   ],
   "ms": 536
  }
 },
 {
  "text": "make it dark",
  "out": {
   "kind": "do",
   "label": "Set theme to dark",
   "ops": [
    {
     "op": "setting",
     "name": "theme",
     "value": "dark"
    }
   ],
   "p": 0.7955273856,
   "how": [
    {
     "title": "What should happen?",
     "of": 12,
     "picks": [
      [
       "screen",
       78
      ],
      [
       "show",
       5
      ],
      [
       "go",
       5
      ]
     ]
    },
    {
     "title": "Which theme?",
     "of": 6,
     "picks": [
      [
       "dark",
       97
      ],
      [
       "(unsaid)",
       1
      ]
     ]
    }
   ],
   "ms": 162
  }
 },
 {
  "text": "open the orders page",
  "out": {
   "kind": "do",
   "label": "Open Orders",
   "ops": [],
   "p": 0.8540694600000001,
   "go": "orders",
   "how": [
    {
     "title": "What should happen?",
     "of": 12,
     "picks": [
      [
       "go",
       89
      ],
      [
       "show",
       2
      ],
      [
       "first",
       2
      ]
     ]
    },
    {
     "title": "Which page?",
     "of": 6,
     "picks": [
      [
       "orders",
       96
      ],
      [
       "overview",
       2
      ]
     ]
    }
   ],
   "ms": 161
  }
 },
 {
  "text": "add marketing to my sidebar",
  "out": {
   "kind": "do",
   "label": "Add Marketing to the sidebar",
   "ops": [
    {
     "op": "pin",
     "page": "marketing"
    }
   ],
   "p": 0.8314674599999999,
   "how": [
    {
     "title": "What should happen?",
     "of": 12,
     "picks": [
      [
       "pin",
       94
      ],
      [
       "go",
       1
      ]
     ]
    },
    {
     "title": "Which page?",
     "of": 6,
     "picks": [
      [
       "marketing",
       88
      ],
      [
       "(none)",
       9
      ],
      [
       "overview",
       1
      ]
     ]
    }
   ],
   "ms": 163
  }
 },
 {
  "text": "put the sidebar on the right",
  "out": {
   "kind": "do",
   "label": "Move Sidebar to the right",
   "ops": [
    {
     "op": "dock",
     "id": "sidebar",
     "side": "right"
    }
   ],
   "p": 0.89789635,
   "how": [
    {
     "title": "What should happen?",
     "of": 12,
     "picks": [
      [
       "dock",
       93
      ]
     ]
    },
    {
     "title": "Which side?",
     "of": 4,
     "picks": [
      [
       "right",
       97
      ],
      [
       "(unsaid)",
       2
      ],
      [
       "left",
       1
      ]
     ]
    }
   ],
   "ms": 152
  }
 },
 {
  "text": "sunset colors, last 90 days",
  "out": {
   "kind": "do",
   "label": "Set theme to sunset. Set period to 90 days",
   "ops": [
    {
     "op": "setting",
     "name": "theme",
     "value": "sunset"
    },
    {
     "op": "setting",
     "name": "period",
     "value": "90 days"
    }
   ],
   "p": 0.711958648257,
   "how": [
    {
     "title": "What should happen?",
     "of": 12,
     "picks": [
      [
       "screen",
       65
      ],
      [
       "show",
       21
      ],
      [
       "go",
       3
      ]
     ]
    },
    {
     "title": "Which theme?",
     "of": 6,
     "picks": [
      [
       "sunset",
       99
      ]
     ]
    },
    {
     "title": "Which period?",
     "of": 4,
     "picks": [
      [
       "90 days",
       99
      ]
     ]
    }
   ],
   "ms": 386
  }
 }
];
