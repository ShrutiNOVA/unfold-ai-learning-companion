const personal = /[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b(?:my name is|my phone number|my home address|i live at)\b|(?:\+\d{1,3}[ .-]?)?(?:\(\d{3}\)|\b\d{3})[ .-]?\d{3}[ .-]?\d{4}\b|\b\d{10,}\b/i

export const containsPersonalDetails = (text: string) => personal.test(text)
