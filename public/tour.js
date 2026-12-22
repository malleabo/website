/* The model's real answers to the tour's requests. Made by `npm run record`: don't edit by hand. */
export default [
 {
  "text": "show sales, reviews and low stock",
  "out": {
   "kind": "do",
   "label": "Show Key number, revenue. Show Reviews. Show Low stock",
   "ops": [
    {
     "op": "insert",
     "id": "kpi-revenue",
     "type": "Kpi",
     "props": {
      "metric": "revenue"
     },
     "after": "start"
    },
    {
     "op": "insert",
     "id": "reviews",
     "type": "Reviews",
     "after": "start"
    },
    {
     "op": "insert",
     "id": "low-stock",
     "type": "LowStock",
     "after": "start"
    }
   ],
   "p": 0.6313128736887297,
   "how": [
    {
     "title": "What should happen?",
     "of": 12,
     "picks": [
      [
       "show",
       79
      ],
      [
       "go",
       4
      ],
      [
       "screen",
       4
      ]
     ]
    },
    {
     "title": "Which widget shows that?",
     "of": 31,
     "picks": [
      [
       "LowStock",
       42
      ],
      [
       "Reviews",
       24
      ],
      [
       "Kpi: revenue",
       5
      ]
     ]
    }
   ],
   "ms": 659
  }
 },
 {
  "text": "when are we busiest?",
  "out": {
   "kind": "do",
   "label": "Show Busy hours",
   "ops": [
    {
     "op": "insert",
     "id": "busy-hours",
     "type": "BusyHours",
     "after": "start"
    }
   ],
   "p": 0.5962499569140899,
   "how": [
    {
     "title": "What should happen?",
     "of": 12,
     "picks": [
      [
       "show",
       78
      ],
      [
       "other",
       8
      ],
      [
       "go",
       5
      ]
     ]
    },
    {
     "title": "Which widget shows that?",
     "of": 31,
     "picks": [
      [
       "BusyHours",
       72
      ],
      [
       "TrendChart: visits",
       9
      ],
      [
       "TrendChart",
       3
      ]
     ]
    }
   ],
   "ms": 342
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
   "p": 0.835576389245,
   "how": [
    {
     "title": "What should happen?",
     "of": 12,
     "picks": [
      [
       "screen",
       82
      ],
      [
       "show",
       5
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
   "ms": 271
  }
 },
 {
  "text": "put reviews first",
  "out": {
   "kind": "do",
   "label": "Move to the top: Reviews",
   "ops": [
    {
     "op": "move",
     "id": "reviews",
     "after": "start"
    }
   ],
   "p": 0.83729846,
   "how": [
    {
     "title": "What should happen?",
     "of": 12,
     "picks": [
      [
       "first",
       88
      ],
      [
       "show",
       2
      ],
      [
       "pin",
       2
      ]
     ]
    },
    {
     "title": "Which one on the screen?",
     "of": 7,
     "picks": [
      [
       "reviews",
       95
      ],
      [
       "sidebar",
       3
      ],
      [
       "(absent)",
       1
      ]
     ]
    }
   ],
   "ms": 156
  }
 },
 {
  "text": "show me marketing",
  "out": {
   "kind": "do",
   "label": "Open Marketing",
   "ops": [
    {
     "op": "pin",
     "page": "marketing"
    }
   ],
   "p": 0.40745825,
   "go": "marketing",
   "how": [
    {
     "title": "What should happen?",
     "of": 12,
     "picks": [
      [
       "go",
       43
      ],
      [
       "show",
       29
      ],
      [
       "first",
       5
      ]
     ]
    },
    {
     "title": "Which page?",
     "of": 7,
     "picks": [
      [
       "marketing",
       94
      ],
      [
       "(none)",
       3
      ],
      [
       "overview",
       2
      ]
     ]
    }
   ],
   "ms": 250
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
   "p": 0.628951343872,
   "how": [
    {
     "title": "What should happen?",
     "of": 12,
     "picks": [
      [
       "screen",
       54
      ],
      [
       "show",
       28
      ],
      [
       "go",
       4
      ]
     ]
    },
    {
     "title": "Which theme?",
     "of": 6,
     "picks": [
      [
       "sunset",
       98
      ]
     ]
    },
    {
     "title": "Which period?",
     "of": 4,
     "picks": [
      [
       "90 days",
       98
      ]
     ]
    }
   ],
   "ms": 515
  }
 }
];
