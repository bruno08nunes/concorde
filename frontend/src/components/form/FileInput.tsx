import { Plus } from "lucide-react";
import IconLabel from "../IconLabel";
import { toast } from "sonner";

export default function FileInput({
    setFiles,
}: {
    setFiles: (files: File[]) => void;
}) {
    return (
        <IconLabel inputId="files">
            <input
                type="file"
                name="files"
                id="files"
                multiple
                
                className="hidden"
                onChange={(e) => {
                    const newFiles = e.currentTarget.files
                        ? Array.from(e.currentTarget.files).filter(
                              (file) =>
                                  file.type.startsWith("video/") ||
                                  file.type.startsWith("image/") ||
                                  file.type.startsWith("audio/") ||
                                  file.type.endsWith("pdf")
                          )
                        : null;

                    if (!newFiles || newFiles.length === 0) {
                        setFiles([]);
                        return;
                    }

                    if (newFiles.length > 5) {
                        setFiles(newFiles.filter((_, i) => i <= 4));
                        toast("Limite de arquivos excedido!", {
                            position: "top-center",
                            style: {
                                color: "red"
                            }
                        })
                        return;
                    }

                    setFiles(newFiles);
                }}
            />
            <Plus className="size-5 sm:size-6" />
        </IconLabel>
    );
}
