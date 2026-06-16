import { Injectable, signal } from '@angular/core';
import { environment } from '../../environments/environment';

export interface UploadState {
  progress: number;   // 0–100
  uploading: boolean;
  error: string | null;
}

@Injectable({ providedIn: 'root' })
export class ImageUploadService {
  readonly state = signal<UploadState>({ progress: 0, uploading: false, error: null });

  private get cloudName(): string { return environment.cloudinary.cloudName; }
  private get preset(): string { return environment.cloudinary.uploadPreset; }

  /**
   * Faz upload de uma imagem para o Cloudinary via upload preset não-assinado.
   * Retorna a `secure_url` pública quando completo.
   *
   * @param file   Arquivo selecionado pelo usuário
   * @param folder Pasta lógica no Cloudinary (ex: "avatars/42")
   */
  upload(file: File, folder = 'avatars'): Promise<string> {
    return new Promise((resolve, reject) => {
      const url = `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`;

      const form = new FormData();
      form.append('file', file);
      form.append('upload_preset', this.preset);
      // `folder` agrupa as imagens; preset unsigned aceita este parâmetro.
      if (folder) form.append('folder', folder.replace(/\/[^/]*$/, '') || folder);

      const xhr = new XMLHttpRequest();
      xhr.open('POST', url);

      this.state.set({ progress: 0, uploading: true, error: null });

      xhr.upload.onprogress = (e) => {
        if (!e.lengthComputable) return;
        const progress = Math.round((e.loaded / e.total) * 100);
        this.state.update(s => ({ ...s, progress }));
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const res = JSON.parse(xhr.responseText);
            this.state.set({ progress: 100, uploading: false, error: null });
            resolve(res.secure_url as string);
          } catch {
            const msg = 'Resposta inválida do Cloudinary.';
            this.state.set({ progress: 0, uploading: false, error: msg });
            reject(new Error(msg));
          }
        } else {
          // Cloudinary retorna { error: { message } } em falhas.
          let msg = `Falha no upload (HTTP ${xhr.status}).`;
          try { msg = JSON.parse(xhr.responseText)?.error?.message ?? msg; } catch { /* ignore */ }
          this.state.set({ progress: 0, uploading: false, error: msg });
          reject(new Error(msg));
        }
      };

      xhr.onerror = () => {
        const msg = 'Erro de rede ao enviar a imagem.';
        this.state.set({ progress: 0, uploading: false, error: msg });
        reject(new Error(msg));
      };

      xhr.send(form);
    });
  }

  /**
   * Deletar no Cloudinary exige assinatura com o API Secret, que NÃO pode
   * ficar no frontend. Imagens antigas ficam órfãs até uma limpeza no backend.
   * Mantido como no-op para preservar a interface do componente.
   */
  async delete(_publicId: string): Promise<void> {
    return;
  }

  /** Extrai o public_id de uma URL do Cloudinary (sem versão nem extensão). */
  pathFromUrl(url: string): string | null {
    try {
      // .../upload/v1234567890/avatars/abc123.jpg  ->  avatars/abc123
      const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[a-zA-Z0-9]+)?$/);
      return match ? match[1] : null;
    } catch {
      return null;
    }
  }

  /** Valida tipo e tamanho antes do upload. */
  validate(file: File, maxMb = 2): string | null {
    if (!file.type.startsWith('image/')) return 'Apenas imagens são aceitas.';
    if (file.size > maxMb * 1024 * 1024) return `Tamanho máximo: ${maxMb} MB.`;
    return null;
  }
}
