const fs = require('fs');
const path = require('path');

// Ensure data folder exists inside backend
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

function getFilePath(modelName) {
  return path.join(dataDir, `${modelName.toLowerCase()}s.json`);
}

function readData(modelName) {
  const filePath = getFilePath(modelName);
  if (!fs.existsSync(filePath)) {
    return [];
  }
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (e) {
    return [];
  }
}

function writeData(modelName, data) {
  const filePath = getFilePath(modelName);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function generateId() {
  return require('crypto').randomBytes(12).toString('hex');
}

function filterData(data, query) {
  if (!query || Object.keys(query).length === 0) return data;
  return data.filter(item => {
    for (const key in query) {
      const qVal = query[key];
      const itemVal = item[key];
      if (qVal === undefined || itemVal === undefined) return false;
      if (qVal.toString() !== itemVal.toString()) return false;
    }
    return true;
  });
}

function validateDoc(doc, schema, modelName) {
  const errors = {};
  const definition = schema.definition;

  for (const key in definition) {
    const rule = definition[key];
    if (!rule) continue;

    // Normalize rule to object
    let ruleObj = {};
    if (typeof rule === 'function') {
      ruleObj = { type: rule };
    } else if (typeof rule === 'object' && !Array.isArray(rule)) {
      ruleObj = rule;
    } else {
      ruleObj = { type: rule };
    }

    // Apply defaults if undefined
    if (doc[key] === undefined && ruleObj.default !== undefined) {
      if (typeof ruleObj.default === 'function') {
        doc[key] = ruleObj.default();
      } else {
        doc[key] = ruleObj.default;
      }
    }

    // Apply trim if true
    if (ruleObj.trim && typeof doc[key] === 'string') {
      doc[key] = doc[key].trim();
    }

    // Apply lowercase if true
    if (ruleObj.lowercase && typeof doc[key] === 'string') {
      doc[key] = doc[key].toLowerCase();
    }

    // Check required
    if (ruleObj.required) {
      const val = doc[key];
      if (val === undefined || val === null || val === '') {
        const msg = Array.isArray(ruleObj.required) ? ruleObj.required[1] : `${key} is required`;
        errors[key] = { message: msg };
        continue;
      }
    }

    // If value is present, check other constraints
    if (doc[key] !== undefined && doc[key] !== null && doc[key] !== '') {
      // Check match (regex)
      if (ruleObj.match) {
        const [regex, msg] = ruleObj.match;
        if (!regex.test(doc[key])) {
          errors[key] = { message: msg };
          continue;
        }
      }

      // Check enum
      if (ruleObj.enum) {
        let allowed = [];
        let msg = `${doc[key]} is not a valid enum value`;
        if (Array.isArray(ruleObj.enum)) {
          allowed = ruleObj.enum;
        } else if (ruleObj.enum.values) {
          allowed = ruleObj.enum.values;
          if (ruleObj.enum.message) {
            msg = ruleObj.enum.message.replace('{VALUE}', doc[key]);
          }
        }

        if (!allowed.includes(doc[key])) {
          errors[key] = { message: msg };
          continue;
        }
      }

      // Check unique
      if (ruleObj.unique) {
        const data = readData(modelName);
        const duplicate = data.find(d => d[key] === doc[key] && d._id.toString() !== doc._id.toString());
        if (duplicate) {
          const err = new Error('Duplicate key error');
          err.code = 11000;
          err.keyValue = { [key]: doc[key] };
          throw err;
        }
      }
    }
  }

  if (Object.keys(errors).length > 0) {
    const valErr = new Error('Validation failed');
    valErr.name = 'ValidationError';
    valErr.errors = errors;
    throw valErr;
  }
}

const schemas = {};
const models = {};

class Schema {
  constructor(definition, options) {
    this.definition = definition;
    this.options = options;
  }
}
Schema.Types = { ObjectId: 'ObjectId' };

class Query {
  constructor(results, modelName) {
    this.results = results;
    this.modelName = modelName;
    this._populates = [];
  }

  populate(path, select) {
    this._populates.push({ path, select });
    return this;
  }

  async exec() {
    let list = JSON.parse(JSON.stringify(this.results));
    for (const pop of this._populates) {
      const { path: fieldPath, select } = pop;
      const modelSchema = schemas[this.modelName];
      const fieldRule = modelSchema ? modelSchema.definition[fieldPath] : null;

      let refModelName = null;
      if (fieldRule) {
        if (fieldRule.ref) {
          refModelName = fieldRule.ref;
        } else if (typeof fieldRule === 'object' && !Array.isArray(fieldRule)) {
          refModelName = fieldRule.ref;
        }
      }
      if (!refModelName) continue;

      const refData = readData(refModelName);
      const selectKeys = select ? select.split(' ') : [];

      for (const item of list) {
        const refId = item[fieldPath];
        if (!refId) continue;

        const matched = refData.find(d => d._id.toString() === refId.toString());
        if (matched) {
          let populatedObj = { _id: matched._id };
          if (selectKeys.length > 0) {
            selectKeys.forEach(k => {
              if (matched[k] !== undefined) {
                populatedObj[k] = matched[k];
              }
            });
          } else {
            populatedObj = JSON.parse(JSON.stringify(matched));
          }
          item[fieldPath] = populatedObj;
        } else {
          item[fieldPath] = null;
        }
      }
    }
    return list;
  }

  async then(resolve, reject) {
    try {
      const data = await this.exec();
      resolve(data);
    } catch (err) {
      reject(err);
    }
  }
}

function createModelClass(modelName, schema) {
  const Model = class {
    constructor(data) {
      if (data) {
        Object.assign(this, data);
      }
      if (!this._id) {
        this._id = generateId();
      }
    }

    static async countDocuments(query) {
      let data = readData(modelName);
      if (query) {
        data = filterData(data, query);
      }
      return data.length;
    }

    static async insertMany(docs) {
      const data = readData(modelName);
      const newDocs = [];
      for (const doc of docs) {
        const instance = new Model(doc);
        validateDoc(instance, schema, modelName);
        if (schema.options && schema.options.timestamps) {
          instance.createdAt = new Date().toISOString();
          instance.updatedAt = new Date().toISOString();
        }
        newDocs.push(instance);
        data.push(JSON.parse(JSON.stringify(instance)));
      }
      writeData(modelName, data);
      return newDocs;
    }

    static async create(doc) {
      const data = readData(modelName);
      const instance = new Model(doc);
      validateDoc(instance, schema, modelName);
      if (schema.options && schema.options.timestamps) {
        instance.createdAt = new Date().toISOString();
        instance.updatedAt = new Date().toISOString();
      }
      data.push(JSON.parse(JSON.stringify(instance)));
      writeData(modelName, data);
      return instance;
    }

    static async findOne(query) {
      const data = readData(modelName);
      const filtered = filterData(data, query);
      if (filtered.length === 0) return null;
      return new Model(filtered[0]);
    }

    static find(query) {
      const data = readData(modelName);
      const filtered = filterData(data, query).map(d => new Model(d));
      return new Query(filtered, modelName);
    }

    static async findById(id) {
      if (!id) return null;
      const data = readData(modelName);
      const matched = data.find(d => d._id.toString() === id.toString());
      if (!matched) return null;
      return new Model(matched);
    }

    async save() {
      validateDoc(this, schema, modelName);
      const data = readData(modelName);
      const index = data.findIndex(d => d._id.toString() === this._id.toString());
      if (schema.options && schema.options.timestamps) {
        this.updatedAt = new Date().toISOString();
        if (index === -1) {
          this.createdAt = new Date().toISOString();
        }
      }
      const plainObj = JSON.parse(JSON.stringify(this));
      if (index === -1) {
        data.push(plainObj);
      } else {
        data[index] = plainObj;
      }
      writeData(modelName, data);
      return this;
    }
  };

  return Model;
}

async function connect(uri) {
  console.log('Connected to Local File DB successfully (not using MongoDB).');
  return {
    connection: {
      on: () => {},
      once: () => {}
    }
  };
}

module.exports = {
  connect,
  Schema,
  model: function(name, schema) {
    if (models[name]) return models[name];
    schemas[name] = schema;
    const ModelClass = createModelClass(name, schema);
    models[name] = ModelClass;
    return ModelClass;
  },
  Types: {
    ObjectId: function(val) {
      if (val) return val;
      return generateId();
    }
  }
};
