'use strict';

const sessionOpts = (session) => (session ? { session } : {});

/**
 * Generic data-access wrapper around a Mongoose model.
 * Services never talk to Mongoose directly for standard operations.
 */
class BaseRepository {
  constructor(model) {
    this.model = model;
  }

  async create(data, { session } = {}) {
    const [doc] = await this.model.create([data], sessionOpts(session));
    return doc;
  }

  applyOptions(
    query,
    { select, populate, lean = false, session, sort, skip, limit } = {},
  ) {
    if (select) query = query.select(select);
    if (populate) query = query.populate(populate);
    if (sort) query = query.sort(sort);
    if (typeof skip === "number") query = query.skip(skip);
    if (typeof limit === "number") query = query.limit(limit);
    if (session) query = query.session(session);
    if (lean) query = query.lean();
    return query;
  }

  findById(id, options = {}) {
    return this.applyOptions(this.model.findById(id), options).exec();
  }

  findOne(filter, options = {}) {
    return this.applyOptions(this.model.findOne(filter), options).exec();
  }

  find(filter, options = {}) {
    return this.applyOptions(this.model.find(filter), options).exec();
  }

  count(filter = {}) {
    return this.model.countDocuments(filter).exec();
  }

  aggregate(pipeline = []) {
    return this.model.aggregate(pipeline).exec();
  }

  exists(filter) {
    return this.model.exists(filter);
  }

  async paginate(
    filter,
    {
      page = 1,
      limit = 20,
      sort = { createdAt: -1 },
      select,
      populate,
      lean = false,
    } = {},
  ) {
    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      this.find(filter, { sort, skip, limit, select, populate, lean }),
      this.count(filter),
    ]);
    return { items, total };
  }

  save(doc, { session } = {}) {
    return doc.save(sessionOpts(session));
  }

  updateById(id, update, { session, select, populate } = {}) {
    const query = this.model.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
      context: "query",
      ...sessionOpts(session),
    });
    return this.applyOptions(query, { select, populate }).exec();
  }

  updateOne(filter, update, { session } = {}) {
    return this.model
      .updateOne(filter, update, {
        runValidators: true,
        ...sessionOpts(session),
      })
      .exec();
  }

  updateMany(filter, update, { session } = {}) {
    return this.model.updateMany(filter, update, sessionOpts(session)).exec();
  }

  deleteById(id, { session } = {}) {
    return this.model.findByIdAndDelete(id, sessionOpts(session)).exec();
  }

  deleteMany(filter, { session } = {}) {
    return this.model.deleteMany(filter, sessionOpts(session)).exec();
  }
}

module.exports = BaseRepository;
