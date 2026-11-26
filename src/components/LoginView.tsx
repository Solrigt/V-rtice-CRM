import { useState } from 'react';
import { ArrowRight, Building2, CheckSquare, Kanban, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

const HERO_IMAGE = '/src/assets/images/crm_login_architecture_1795698692745.jpg';

export function LoginView() {
  const { loginWithGoogle, signingIn, authError } = useAuth();
  const [imgError, setImgError] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 grid grid-cols-1 lg:grid-cols-12">
      {/* Left column: Brand + Sign-in action */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-between px-6 py-10 sm:px-12 lg:px-16 bg-white border-r border-slate-200">
        <div>
          <span className="text-xl font-bold tracking-tight text-slate-900 font-display">
            Vértice
          </span>
        </div>

        <div className="my-12 max-w-md">
          <p className="text-xs font-medium text-slate-500 mb-3">
            Gestión comercial B2B
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-slate-900 leading-tight mb-4">
            Control total de tu cartera, oportunidades y seguimiento comercial.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed mb-8">
            Centraliza empresas, contactos, pipeline de ventas y tareas diarias en un entorno privado sincronizado en la nube.
          </p>

          <button
            type="button"
            onClick={loginWithGoogle}
            disabled={signingIn}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-3 bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 whitespace-nowrap"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.48-1.69 4.35-5.27 4.35-3.17 0-5.76-2.62-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.01.77 3.7 1.43l2.52-2.44C16.77 4.1 14.68 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.5s4.01 9.3 8.97 9.3c5.18 0 8.61-3.64 8.61-8.77 0-.59-.07-1.04-.15-1.93z"
              />
            </svg>
            <span>{signingIn ? 'Conectando con Google...' : 'Continuar con Google'}</span>
            {!signingIn && <ArrowRight className="w-4 h-4 shrink-0" />}
          </button>

          {authError && (
            <div
              role="alert"
              className="mt-4 p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
            >
              {authError}
            </div>
          )}

          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="flex items-start gap-3">
              <Kanban className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900">Pipeline visual</p>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  Etapas de venta, probabilidad de cierre y pronóstico ponderado.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Building2 className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900">Empresas 360°</p>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  Relaciona cada cuenta con sus contactos, ofertas e historial.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Users className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900">Cartera de contactos</p>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  Búsqueda instantánea, filtros por estado y exportación CSV.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckSquare className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900">Agenda comercial</p>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  Llamadas, reuniones y tareas con control de vencimientos.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-500">
          Acceso protegido mediante autenticación de cuenta Google.
        </div>
      </div>

      {/* Right column: Architectural visual */}
      <div className="hidden lg:block lg:col-span-6 xl:col-span-7 relative bg-slate-900 overflow-hidden">
        {!imgError ? (
          <img
            src={HERO_IMAGE}
            alt="Sala de reuniones moderna en arquitectura minimalista con luz natural"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent flex flex-col justify-end p-12 xl:p-16">
          <div className="max-w-lg">
            <p className="text-lg xl:text-xl font-medium text-white leading-snug">
              Diseñado para equipos comerciales que necesitan claridad en cada etapa de negociación sin ruido innecesario.
            </p>
            <div className="mt-4 flex items-center gap-3 text-xs text-slate-300">
              <span>Empresas y contactos</span>
              <span aria-hidden="true">·</span>
              <span>Tablero de oportunidades</span>
              <span aria-hidden="true">·</span>
              <span>Exportación CSV</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
