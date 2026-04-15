import { Injectable, signal } from '@angular/core';
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getStorage,
  ref,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { environment } from '../../environments/environment';

export interface UploadState {
  progress: number;   // 0–100
  uploading: boolean;
  error: string | null;
}

@Injectable({ providedIn: 'root' })
export class ImageUploadService {
  private app: FirebaseApp;

  readonly state = signal<UploadState>({ progress: 0, uploading: false, error: null });

  constructor() {
    // Evita reinicializar se já existe uma instância
    this.app = getApps().length
      ? getApps()[0]
      : initializeApp(environment.firebase);
  }

  /**
   * Faz upload de um arquivo de imagem para o Firebase Storage.
   * Retorna a URL pública de download quando completo.
   *
   * @param file   Arquivo selecionado pelo usuário
   * @param path   Caminho no Storage (ex: "avatars/42")
   */
  upload(file: File, path: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const storage  = getStorage(this.app);
      const fileRef  = ref(storage, path);
      const task     = uploadBytesResumable(fileRef, file, {
        contentType: file.type,
      });

      this.state.set({ progress: 0, uploading: true, error: null });

      task.on(
        'state_changed',
        (snap) => {
          const progress = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
          this.state.update(s => ({ ...s, progress }));
        },
        (err) => {
          this.state.set({ progress: 0, uploading: false, error: err.message });
          reject(err);
        },
        async () => {
          const url = await getDownloadURL(task.snapshot.ref);
          this.state.set({ progress: 100, uploading: false, error: null });
          resolve(url);
        },
      );
    });
  }

  /** Remove um arquivo pelo caminho no Storage. Ignora erros se não existir. */
  async delete(path: string): Promise<void> {
    try {
      const storage = getStorage(this.app);
      await deleteObject(ref(storage, path));
    } catch {
      // arquivo pode não existir — ignorar
    }
  }

  /** Extrai o caminho do Storage a partir de uma URL pública do Firebase. */
  pathFromUrl(url: string): string | null {
    try {
      const match = decodeURIComponent(url).match(/\/o\/(.+?)\?/);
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
