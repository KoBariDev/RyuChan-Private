import Trash2 from 'lucide-react/dist/esm/icons/trash-2';
import ChevronUp from 'lucide-react/dist/esm/icons/chevron-up';
import ChevronDown from 'lucide-react/dist/esm/icons/chevron-down';
import Upload from 'lucide-react/dist/esm/icons/upload';
import Link from 'lucide-react/dist/esm/icons/link';
import Camera from 'lucide-react/dist/esm/icons/camera';
import ImageIcon from 'lucide-react/dist/esm/icons/image';
import { AdminThumbnail, VARIANT_LABELS, VARIANT_OPTIONS } from './album-admin-shared'
import { detectVariant } from '@/lib/photo-utils'
import type { Photo } from '@/data/albums'

/** 相册信息 / 照片两个标签页（原 AlbumAdmin 内 JSX，机械抽出；ctx 为 AlbumAdmin 传入的状态） */
export function AlbumInfoTab(ctx: any) {
  const { album, canEdit, updateField, iconQuery, iconResults, iconSearching, handleIconInput, setDeleteConfirm, photos, visiblePhotoCount, setVisiblePhotoCount, urlInput, setUrlInput, dragOver, handleDragOver, handleDragLeave, handleDrop, handleFileInput, fileInputRef, handleAddUrl, updatePhoto, deletePhoto, reorderPhotos, handleDeletePhoto, setIconResults, setIconQuery, addPendingPhoto } = ctx
  return (
                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-semibold text-base-content/70 mb-1.5 block">
                        封面标题（事件名）
                      </label>
                      <input
                        type="text"
                        value={album.event}
                        onChange={(e) => updateField('event', e.target.value)}
                        disabled={!canEdit}
                        className="input input-bordered w-full"
                        placeholder="如：夏日旅行"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-base-content/70 mb-1.5 block">
                        子标题
                      </label>
                      <input
                        type="text"
                        value={album.title}
                        onChange={(e) => updateField('title', e.target.value)}
                        disabled={!canEdit}
                        className="input input-bordered w-full"
                        placeholder="如：青岛海滨"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-semibold text-base-content/70 mb-1.5 block">
                          日期
                        </label>
                        <input
                          type="date"
                          value={album.date}
                          onChange={(e) => updateField('date', e.target.value)}
                          disabled={!canEdit}
                          className="input input-bordered w-full"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-semibold text-base-content/70 mb-1.5 block">
                          图标（Emoji 或 Iconify）
                        </label>
                        <input
                          type="text"
                          value={album.icon || ''}
                          onChange={(e) => { updateField('icon', e.target.value); setIconResults([]) }}
                          disabled={!canEdit}
                          className="input input-bordered w-full"
                          placeholder="🌊 或 lucide:camera"
                        />
                        <div className="relative mt-1.5">
                          <input
                            type="text"
                            value={iconQuery}
                            onChange={(e) => handleIconInput(e.target.value)}
                            disabled={!canEdit}
                            className="input input-sm input-bordered w-full bg-base-100 pr-8"
                            placeholder="搜索矢量图标..."
                          />
                          {iconSearching && <span className="absolute right-3 top-1/2 -translate-y-1/2 loading loading-spinner loading-xs text-primary" />}
                        </div>
                        {iconResults.length > 0 && (
                          <div className="grid grid-cols-6 gap-1.5 mt-2 max-h-32 overflow-y-auto p-1">
                            {iconResults.map((ic: any) => {
                              const ci = ic.indexOf(':')
                              const p = ic.slice(0, ci)
                              const n = ic.slice(ci + 1)
                              return (
                                <button key={ic} type="button"
                                  onClick={() => { updateField('icon', ic); setIconResults([]); setIconQuery('') }}
                                  className="flex flex-col items-center gap-0.5 p-1.5 rounded-lg border bg-base-100 border-base-200 hover:border-primary/30 hover:bg-primary/5 transition-colors">
                                  <object data={`https://api.iconify.design/${p}/${n}.svg?width=20&height=20`} type="image/svg+xml" className="w-5 h-5 pointer-events-none" aria-label={ic}>
                                    <span className="w-5 h-5" />
                                  </object>
                                  <span className="text-[9px] text-base-content/40 truncate w-full text-center">{n}</span>
                                </button>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="text-sm font-semibold text-base-content/70 mb-1.5 block">
                        描述
                      </label>
                      <textarea
                        value={album.description || ''}
                        onChange={(e) => updateField('description', e.target.value)}
                        disabled={!canEdit}
                        className="textarea textarea-bordered w-full"
                        rows={3}
                        placeholder="相册描述..."
                      />
                    </div>

                    {/* Preview card */}
                    <div className="mt-6 p-4 bg-base-200/50 rounded-2xl border border-base-300">
                      <p className="text-xs font-semibold text-base-content/40 mb-2 uppercase tracking-wide">
                        卡片预览
                      </p>
                      <div className="flex items-center gap-3">
                        {album.icon && (
                          album.icon.includes(':') ? (
                            (() => {
                              const ci = album.icon.indexOf(':')
                              const p = album.icon.slice(0, ci)
                              const n = album.icon.slice(ci + 1)
                              return (
                                <object data={`https://api.iconify.design/${p}/${n}.svg`} type="image/svg+xml" className="w-8 h-8 pointer-events-none shrink-0" aria-label={album.icon}>
                                  <span className="w-8 h-8" />
                                </object>
                              )
                            })()
                          ) : (
                            <span className="text-3xl">{album.icon}</span>
                          )
                        )}
                        <div>
                          <h3 className="font-bold text-base">{album.event}</h3>
                          {album.title && (
                            <p className="text-sm text-base-content/60">{album.title}</p>
                          )}
                          <p className="text-xs text-base-content/40 mt-0.5">
                            {album.date} · {photos.length} 张照片
                          </p>
                        </div>
                      </div>
                      {album.description && (
                        <p className="text-sm text-base-content/50 mt-2 italic">
                          "{album.description}"
                        </p>
                      )}
                    </div>
                  </div>
  )
}

export function AlbumPhotosTab(ctx: any) {
  const { album, canEdit, updateField, iconQuery, iconResults, iconSearching, handleIconInput, setDeleteConfirm, photos, visiblePhotoCount, setVisiblePhotoCount, urlInput, setUrlInput, dragOver, handleDragOver, handleDragLeave, handleDrop, handleFileInput, fileInputRef, handleAddUrl, updatePhoto, deletePhoto, reorderPhotos, handleDeletePhoto, setIconResults, setIconQuery, addPendingPhoto } = ctx
  return (
                  <div className="space-y-6">
                    {/* Add photo section */}
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`relative border-2 border-dashed rounded-2xl p-6 text-center transition-colors ${dragOver
                        ? 'border-primary bg-primary/5'
                        : 'border-base-300 hover:border-primary/50 bg-base-200/30'
                        }`}
                    >
                      {dragOver ? (
                        <div className="text-primary">
                          <Upload className="w-10 h-10 mx-auto mb-2 animate-bounce" />
                          <p className="font-semibold">松开以上传图片</p>
                        </div>
                      ) : (
                        <>
                          <ImageIcon className="w-10 h-10 mx-auto mb-2 text-base-content/20" />
                          <p className="text-sm text-base-content/50 mb-4">
                            拖拽图片到此处，或通过下方方式添加
                          </p>
                        </>
                      )}

                      {/* Row 1: upload button + hint */}
                      <div className="flex items-center justify-between gap-3 mb-3 w-full max-w-md mx-auto">
                        <span className="text-xs text-base-content/40">
                          通过 URL 添加（一行一个，批量粘贴）
                        </span>
                        <button
                          onClick={() => fileInputRef.current?.click()}
                          className="btn btn-sm btn-primary gap-1.5 shadow-lg shadow-primary/20"
                        >
                          <Upload className="w-4 h-4" />
                          上传图片
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleFileInput}
                          className="hidden"
                        />
                      </div>

                      {/* Row 2: full-width URL textarea + add button */}
                      <div className="flex gap-2 items-stretch max-w-md mx-auto">
                        <textarea
                          value={urlInput}
                          onChange={(e) => setUrlInput(e.target.value)}
                          placeholder="https://example.com/photo1.jpg&#10;https://example.com/photo2.jpg"
                          className="textarea textarea-bordered textarea-sm flex-1 h-[40px] resize-none"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault()
                              handleAddUrl()
                            }
                          }}
                        />
                        <button
                          onClick={handleAddUrl}
                          disabled={!urlInput.trim()}
                          className="btn btn-sm btn-primary h-auto"
                        >
                          <Link className="w-4 h-4" />
                          添加
                        </button>
                      </div>

                      {/* Photo list */}
                      {photos.length > 0 ? (
                        <div className="mt-4 space-y-3">
                          {photos.slice(0, visiblePhotoCount).map((photo: any, idx: number) => (
                            <div
                              key={`${photo.src}-${idx}`}
                              className="flex items-center gap-3 bg-base-200/50 rounded-xl p-3 border border-base-200 hover:border-base-300 transition-colors group h-[130px]"
                            >
                              {/* Thumbnail */}
                              <AdminThumbnail
                                src={photo.src}
                                alt={photo.title || ''}
                                onLoadDimensions={(w, h) => {
                                  if (!canEdit) return
                                  const realVariant = detectVariant(w, h)
                                  if (realVariant !== photo.variant) {
                                    updatePhoto(album.id, idx, { ...photo, variant: realVariant })
                                  }
                                }}
                              />

                              {/* Edit fields */}
                              <div className="flex-1 min-w-0 space-y-2">
                                <div className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={photo.title || ''}
                                    onChange={(e) =>
                                      canEdit && updatePhoto(album.id, idx, { ...photo, title: e.target.value })
                                    }
                                    placeholder="照片标题"
                                    className="bg-transparent text-base font-semibold outline-none border-b border-transparent hover:border-primary/30 focus:border-primary w-full transition-colors"
                                  />
                                  <select
                                    value={photo.variant}
                                    onChange={(e) =>
                                      canEdit && updatePhoto(album.id, idx, { ...photo, variant: e.target.value as Photo['variant'] })
                                    }
                                    className="text-sm font-medium bg-base-300/50 rounded px-2 py-1 border-0 outline-none cursor-pointer"
                                  >
                                    {VARIANT_OPTIONS.map((v) => (
                                      <option key={v} value={v}>{VARIANT_LABELS[v]}</option>
                                    ))}
                                  </select>
                                </div>
                                <input
                                  type="text"
                                  value={photo.description || ''}
                                  onChange={(e) =>
                                    canEdit && updatePhoto(album.id, idx, { ...photo, description: e.target.value })
                                  }
                                  placeholder="照片描述（可选）"
                                  className="bg-transparent text-sm text-base-content/60 font-medium outline-none border-b border-transparent hover:border-primary/30 focus:border-primary w-full transition-colors"
                                />

                                {/* Source URL */}
                                <div className="text-sm font-medium mt-2 space-y-1.5">
                                  <input
                                    type="text"
                                    value={photo.src}
                                    onChange={(e) =>
                                      canEdit && updatePhoto(album.id, idx, { ...photo, src: e.target.value })
                                    }
                                    placeholder="图片 URL"
                                    className="input input-xs input-bordered w-full text-xs"
                                  />
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={async (e) => {
                                      const f = e.target.files?.[0]
                                      if (!f || !canEdit) return
                                      const previewUrl = URL.createObjectURL(f)
                                      updatePhoto(album.id, idx, { ...photo, src: previewUrl })
                                      // Track file for GitHub upload
                                      const key = `${album.id}::${idx}`
                                      addPendingPhoto(key, { file: f, previewUrl })
                                    }}
                                    className="text-xs"
                                  />
                                </div>
                              </div>

                              {/* Actions */}
                              <div className="flex flex-col items-center gap-1.5 shrink-0">
                                <button
                                  onClick={() => idx > 0 && reorderPhotos(album.id, idx, idx - 1)}
                                  disabled={idx === 0}
                                  className="btn btn-sm btn-ghost text-base-content/30 hover:text-base-content disabled:opacity-10"
                                  title="上移"
                                >
                                  <ChevronUp className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => idx < photos.length - 1 && reorderPhotos(album.id, idx, idx + 1)}
                                  disabled={idx === photos.length - 1}
                                  className="btn btn-sm btn-ghost text-base-content/30 hover:text-base-content disabled:opacity-10"
                                  title="下移"
                                >
                                  <ChevronDown className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => handleDeletePhoto(idx)}
                                  className="btn btn-sm btn-ghost text-base-content/30 hover:text-error"
                                  title="删除"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                          {visiblePhotoCount < photos.length && (
                            <button
                              className="btn btn-sm btn-outline w-full"
                              onClick={() => setVisiblePhotoCount((c: any) => c + 30)}
                            >
                              显示更多（{visiblePhotoCount} / {photos.length}）
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="text-center py-16 text-base-content/20">
                          <Camera className="w-16 h-16 mx-auto mb-3 opacity-20" />
                          <p className="text-lg">暂无照片</p>
                          <p className="text-sm mt-1">拖拽图片或使用上方按钮添加</p>
                        </div>
                      )}

                      {photos.length > 0 && (
                        <p className="text-xs text-base-content/30 text-center">
                          共 {photos.length} 张照片 · 拖拽排序可通过上下箭头调整
                        </p>
                      )}
                    </div>
                  </div>
  )
}
