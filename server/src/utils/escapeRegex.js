// Makes user input safe to use inside a MongoDB $regex, so characters
// such as "(" or "*" are matched literally instead of breaking the query.
module.exports = function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};
