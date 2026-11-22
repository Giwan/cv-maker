(() => {
  "use strict";

  const { QUESTION_TYPE, OPTION_QUESTION_TYPES } = globalThis.cvConstants;

  const isType = (type, expected) => type === expected;

  globalThis.cvQuestionType = {
    isText: (type) => isType(type, QUESTION_TYPE.text),
    isTextarea: (type) => isType(type, QUESTION_TYPE.textarea),
    isRadio: (type) => isType(type, QUESTION_TYPE.radio),
    isSelect: (type) => isType(type, QUESTION_TYPE.select),
    isYear: (type) => isType(type, QUESTION_TYPE.year),
    isDate: (type) => isType(type, QUESTION_TYPE.date),
    isPicklist: (type) => isType(type, QUESTION_TYPE.picklist),
    isPeriod: (type) => isType(type, QUESTION_TYPE.period),
    isPhoto: (type) => isType(type, QUESTION_TYPE.photo),
    isRating: (type) => isType(type, QUESTION_TYPE.rating),
    isGroup: (type) => isType(type, QUESTION_TYPE.group),
    isOptionQuestion: (type) => OPTION_QUESTION_TYPES.includes(type),
  };
})();
