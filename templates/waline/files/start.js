require("/app/vanilla.js");

think.beforeStartServer(() => {
  const model = think.config("model");
  think.config("model", { ...model, [model.type]: { ...model[model.type], logSql: false } });
});
