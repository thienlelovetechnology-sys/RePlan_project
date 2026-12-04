import { MAX_FILE, type UploadDocument } from './pipeline';

export async function readDocument(file: File): Promise<UploadDocument> {
  if (file.size > MAX_FILE) throw new Error(`${file.name} vượt 4 MB.`);
  if (/\.txt$/i.test(file.name)) {
    const content = await file.text();
    if (!content.trim() || content.length > 100000) {
      throw new Error('TXT phải có nội dung và không quá 100.000 ký tự.');
    }
    return { name: file.name, mime: 'text/plain', content };
  }
  if (!/\.pdf$/i.test(file.name)) throw new Error('Chỉ hỗ trợ PDF hoặc TXT ở phiên bản này.');

  const content = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
    reader.onerror = () => reject(new Error('Không đọc được file.'));
    reader.readAsDataURL(file);
  });
  return { name: file.name, mime: 'application/pdf', content };
}
