import { UserCircle } from "lucide-react";

const sizes = {
    "12x12": "sm:w-12 sm:h-12 w-8 h-8",
    "24x24": "w-24 h-24"
}

export default function ProfilePicture({ imgURL, size = "12x12" }: { imgURL: string | null, size?: keyof typeof sizes }) {

    return (
        <>
            {imgURL ? (
                <img
                    src={"http://localhost:3333/uploads/" + imgURL}
                    alt=""
                    className={"rounded-full object-cover aspect-square " + sizes[size]}
                />
            ) : (
                <UserCircle className={sizes[size]} />
            )}
        </>
    );
}
