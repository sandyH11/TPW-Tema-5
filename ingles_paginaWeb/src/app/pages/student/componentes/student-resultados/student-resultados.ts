import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { supabase } from '../../../../supabase.client';

@Component({
  selector: 'app-student-resultados',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './student-resultados.html',
  styleUrls: ['./student-resultados.css'],
})
export class StudentResultadosComponent implements OnInit {
  usuarioId: string = '';
  resultados: any[] = [];
  loading: boolean = true;

  constructor(private cdr: ChangeDetectorRef) {}

  async ngOnInit() {
    await this.obtenerResultados();
  }

  async obtenerResultados() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      this.loading = false;
      return;
    }

    this.usuarioId = user.id;

    const { data, error } = await supabase
      .from('resultados_examen')
      .select(
        `
        *,
        examenes_finales(titulo, descripcion, fecha_aplicacion)
      `,
      )
      .eq('alumno_id', this.usuarioId)
      .order('fecha_registro', { ascending: false });

    if (error) {
      console.log('Error al obtener resultados:', error);
      this.resultados = [];
      this.loading = false;
      this.cdr.detectChanges();
      return;
    }

    this.resultados = data || [];
    this.loading = false;
    this.cdr.detectChanges();
  }

  colorEstado(estado: string) {
    if (estado === 'Aprobado') return 'bg-green-100 text-green-700';
    if (estado === 'No aprobado') return 'bg-red-100 text-red-700';
    return 'bg-yellow-100 text-yellow-700';
  }
}
